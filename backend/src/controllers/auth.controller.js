const prisma = require('../config/database');
const redisClient = require('../config/redis');
const { hashPassword, comparePassword } = require('../utils/password');
const { generateAccessToken, generateRefreshToken } = require('../utils/jwt');
const { generateToken } = require('../utils/token');

// Register new user
const register = async (req, res) => {
    try {
        const { email, password, firstName, lastName, tenantName, tenantSlug } = req.body;

        // Check if user already exists
        const existingUser = await prisma.user.findUnique({
            where: { email }
        });

        if (existingUser) {
            return res.status(400).json({
                success: false,
                message: 'User with this email already exists'
            });
        }

        // Hash password
        const hashedPassword = await hashPassword(password);

        // Create or find tenant
        let tenant;
        if (tenantName) {
            // Create new tenant
            const slug = tenantSlug || tenantName.toLowerCase().replace(/\s+/g, '-');

            const existingTenant = await prisma.tenant.findUnique({
                where: { slug }
            });

            if (existingTenant) {
                return res.status(400).json({
                    success: false,
                    message: 'Organization with this name already exists'
                });
            }

            // Get or create trial plan
            let trialPlan = await prisma.subscriptionPlan.findFirst({
                where: { name: 'Trial', isActive: true }
            });

            if (!trialPlan) {
                // Create a default trial plan if it doesn't exist
                trialPlan = await prisma.subscriptionPlan.create({
                    data: {
                        name: 'Trial',
                        slug: 'trial',
                        description: 'Free trial plan - 1 month',
                        price: 0,
                        billingCycle: 'MONTHLY',
                        maxUsers: 5,
                        maxLeads: 100,
                        maxStorage: 1024, // 1GB
                        features: ['Basic CRM', 'Lead Management', 'Email Support'],
                        isActive: true,
                        isPopular: false
                    }
                });
            }

            // Calculate trial end date (1 month from now)
            const trialEndDate = new Date();
            trialEndDate.setMonth(trialEndDate.getMonth() + 1);

            tenant = await prisma.tenant.create({
                data: {
                    name: tenantName,
                    slug,
                    plan: 'trial',
                    subscriptionPlanId: trialPlan.id,
                    subscriptionStatus: 'TRIAL',
                    subscriptionStartDate: new Date(),
                    subscriptionEndDate: trialEndDate,
                    trialEndsAt: trialEndDate,
                    isActive: true
                }
            });
        } else {
            return res.status(400).json({
                success: false,
                message: 'Organization name is required'
            });
        }

        // Create user
        const user = await prisma.user.create({
            data: {
                email,
                password: hashedPassword,
                firstName,
                lastName,
                tenantId: tenant.id,
                role: 'ADMIN', // First user is admin
                isEmailVerified: false
            },
            select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
                role: true,
                tenantId: true,
                isEmailVerified: true,
                createdAt: true
            }
        });

        // Generate email verification token
        const verificationToken = generateToken();
        await redisClient.setEx(
            `email_verify:${verificationToken}`,
            24 * 60 * 60, // 24 hours
            JSON.stringify({ userId: user.id, email: user.email })
        );

        // Send verification email
        const { sendEmail, buildVerificationEmail } = require('../services/mailer');
        const verificationUrl = `${process.env.FRONTEND_URL}/verify-email?token=${verificationToken}`;
        const { subject, html, text } = buildVerificationEmail({
            firstName: user.firstName,
            verificationUrl,
            tenantName: tenant.name
        });
        try {
            await sendEmail({ to: user.email, subject, html, text });
        } catch (e) {
            console.error('Failed to send verification email:', e.message);
        }

        console.log(`Verification token for ${email}: ${verificationToken}`);
        console.log(`Verification URL: ${process.env.FRONTEND_URL}/verify-email?token=${verificationToken}`);

        // Generate tokens
        const accessToken = generateAccessToken(user.id, tenant.id);
        const refreshToken = generateRefreshToken(user.id, tenant.id);

        // Store refresh token in Redis (optional)
        await redisClient.setEx(`refresh_token:${user.id}`, 7 * 24 * 60 * 60, refreshToken);

        res.status(201).json({
            success: true,
            message: 'User registered successfully. Please check your email to verify your account.',
            data: {
                user,
                tenant: {
                    id: tenant.id,
                    name: tenant.name,
                    slug: tenant.slug
                },
                accessToken,
                refreshToken,
                // Remove this in production
                ...(process.env.NODE_ENV === 'development' && { verificationToken })
            }
        });
    } catch (error) {
        console.error('Register error:', error);
        res.status(500).json({
            success: false,
            message: 'Registration failed',
            error: error.message
        });
    }
};

// Login user
const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        // Find user
        const user = await prisma.user.findUnique({
            where: { email },
            include: {
                tenant: {
                    select: {
                        id: true,
                        name: true,
                        slug: true,
                        isActive: true
                    }
                },
                customRole: {
                    select: {
                        id: true,
                        name: true,
                        permissions: true,
                        isActive: true
                    }
                }
            }
        });

        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            });
        }

        // Check password
        const isPasswordValid = await comparePassword(password, user.password);

        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            });
        }

        // Check if user is active
        if (!user.isActive) {
            return res.status(403).json({
                success: false,
                message: 'Your account has been deactivated'
            });
        }

        // Check if tenant is active
        if (!user.tenant.isActive) {
            return res.status(403).json({
                success: false,
                message: 'Your organization account is inactive'
            });
        }

        // Update last login
        await prisma.user.update({
            where: { id: user.id },
            data: { lastLoginAt: new Date() }
        });

        // Generate tokens
        const accessToken = generateAccessToken(user.id, user.tenantId);
        const refreshToken = generateRefreshToken(user.id, user.tenantId);

        // Store refresh token in Redis
        await redisClient.setEx(`refresh_token:${user.id}`, 7 * 24 * 60 * 60, refreshToken);

        // Remove password from response
        const { password: _, ...userWithoutPassword } = user;

        res.status(200).json({
            success: true,
            message: 'Login successful',
            data: {
                user: userWithoutPassword,
                accessToken,
                refreshToken
            }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({
            success: false,
            message: 'Login failed',
            error: error.message
        });
    }
};

// Get current user
const getMe = async (req, res) => {
    try {
        const user = await prisma.user.findUnique({
            where: { id: req.user.id },
            select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
                phone: true,
                avatar: true,
                role: true,
                isActive: true,
                tenantId: true,
                preferences: true,
                createdAt: true,
                lastLoginAt: true,
                customRole: {
                    select: {
                        id: true,
                        name: true,
                        permissions: true,
                        isActive: true
                    }
                },
                department: {
                    select: {
                        id: true,
                        name: true
                    }
                },
                designation: {
                    select: {
                        id: true,
                        name: true
                    }
                },
                tenant: {
                    select: {
                        id: true,
                        name: true,
                        slug: true,
                        logo: true,
                        plan: true
                    }
                }
            }
        });

        res.status(200).json({
            success: true,
            data: { user }
        });
    } catch (error) {
        console.error('Get me error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch user data',
            error: error.message
        });
    }
};

// Logout
const logout = async (req, res) => {
    try {
        // Remove refresh token from Redis
        await redisClient.del(`refresh_token:${req.user.id}`);

        res.status(200).json({
            success: true,
            message: 'Logout successful'
        });
    } catch (error) {
        console.error('Logout error:', error);
        res.status(500).json({
            success: false,
            message: 'Logout failed',
            error: error.message
        });
    }
};

// Forgot password
const forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;

        // Find user
        const user = await prisma.user.findUnique({
            where: { email }
        });

        if (!user) {
            // Don't reveal if user exists or not
            return res.status(200).json({
                success: true,
                message: 'If the email exists, a password reset link has been sent'
            });
        }

        // Generate reset token
        const resetToken = generateToken();
        const resetTokenExpiry = new Date(Date.now() + 3600000); // 1 hour

        // Store reset token in Redis
        await redisClient.setEx(
            `reset_token:${resetToken}`,
            3600,
            JSON.stringify({ userId: user.id, email: user.email })
        );

        // Send email with reset link
        const { sendEmail, buildResetPasswordEmail } = require('../services/mailer');
        const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`;
        const { subject, html, text } = buildResetPasswordEmail({
            firstName: user.firstName,
            resetUrl
        });
        try {
            await sendEmail({ to: user.email, subject, html, text });
        } catch (e) {
            console.error('Failed to send reset email:', e.message);
        }

        console.log(`Reset token for ${email}: ${resetToken}`);
        console.log(`Reset URL: ${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`);

        res.status(200).json({
            success: true,
            message: 'Password reset link has been sent to your email',
            // Remove this in production
            ...(process.env.NODE_ENV === 'development' && { resetToken })
        });
    } catch (error) {
        console.error('Forgot password error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to process password reset request',
            error: error.message
        });
    }
};

// Reset password
const resetPassword = async (req, res) => {
    try {
        const { token, password } = req.body;

        // Get user data from Redis
        const userData = await redisClient.get(`reset_token:${token}`);

        if (!userData) {
            return res.status(400).json({
                success: false,
                message: 'Invalid or expired reset token'
            });
        }

        const { userId } = JSON.parse(userData);

        // Hash new password
        const hashedPassword = await hashPassword(password);

        // Update user password
        await prisma.user.update({
            where: { id: userId },
            data: { password: hashedPassword }
        });

        // Delete reset token from Redis
        await redisClient.del(`reset_token:${token}`);

        res.status(200).json({
            success: true,
            message: 'Password has been reset successfully'
        });
    } catch (error) {
        console.error('Reset password error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to reset password',
            error: error.message
        });
    }
};

// Refresh token
const refreshToken = async (req, res) => {
    try {
        const { refreshToken } = req.body;

        if (!refreshToken) {
            return res.status(400).json({
                success: false,
                message: 'Refresh token is required'
            });
        }

        // Verify refresh token
        const { verifyRefreshToken } = require('../utils/jwt');
        const decoded = verifyRefreshToken(refreshToken);

        if (!decoded) {
            return res.status(401).json({
                success: false,
                message: 'Invalid or expired refresh token'
            });
        }

        // Check if refresh token exists in Redis
        const storedToken = await redisClient.get(`refresh_token:${decoded.userId}`);

        if (!storedToken || storedToken !== refreshToken) {
            return res.status(401).json({
                success: false,
                message: 'Invalid refresh token'
            });
        }

        // Generate new access token
        const newAccessToken = generateAccessToken(decoded.userId, decoded.tenantId);

        res.status(200).json({
            success: true,
            data: {
                accessToken: newAccessToken
            }
        });
    } catch (error) {
        console.error('Refresh token error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to refresh token',
            error: error.message
        });
    }
};

// Verify email
const verifyEmail = async (req, res) => {
    try {
        const { token } = req.body;

        if (!token) {
            return res.status(400).json({
                success: false,
                message: 'Verification token is required'
            });
        }

        // Get user data from Redis
        const userData = await redisClient.get(`email_verify:${token}`);

        if (!userData) {
            return res.status(400).json({
                success: false,
                message: 'Invalid or expired verification token'
            });
        }

        const { userId, email } = JSON.parse(userData);

        // Check if user exists
        const user = await prisma.user.findUnique({
            where: { id: userId }
        });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        if (user.isEmailVerified) {
            return res.status(400).json({
                success: false,
                message: 'Email is already verified'
            });
        }

        // Update user email verification status
        await prisma.user.update({
            where: { id: userId },
            data: { isEmailVerified: true }
        });

        // Delete verification token from Redis
        await redisClient.del(`email_verify:${token}`);

        res.status(200).json({
            success: true,
            message: 'Email verified successfully'
        });
    } catch (error) {
        console.error('Verify email error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to verify email',
            error: error.message
        });
    }
};

// Resend verification email
const resendVerificationEmail = async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({
                success: false,
                message: 'Email is required'
            });
        }

        // Find user
        const user = await prisma.user.findUnique({
            where: { email }
        });

        if (!user) {
            // Don't reveal if user exists or not
            return res.status(200).json({
                success: true,
                message: 'If the email exists, a verification link has been sent'
            });
        }

        if (user.isEmailVerified) {
            return res.status(400).json({
                success: false,
                message: 'Email is already verified'
            });
        }

        // Generate new verification token
        const verificationToken = generateToken();
        await redisClient.setEx(
            `email_verify:${verificationToken}`,
            24 * 60 * 60, // 24 hours
            JSON.stringify({ userId: user.id, email: user.email })
        );

        // TODO: Send verification email
        // const verificationUrl = `${process.env.FRONTEND_URL}/verify-email?token=${verificationToken}`;
        // await sendEmail({
        //   to: user.email,
        //   subject: 'Verify Your Email',
        //   html: `Click here to verify your email: ${verificationUrl}`
        // });

        console.log(`Verification token for ${email}: ${verificationToken}`);
        console.log(`Verification URL: ${process.env.FRONTEND_URL}/verify-email?token=${verificationToken}`);

        res.status(200).json({
            success: true,
            message: 'Verification email has been sent',
            // Remove this in production
            ...(process.env.NODE_ENV === 'development' && { verificationToken })
        });
    } catch (error) {
        console.error('Resend verification email error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to resend verification email',
            error: error.message
        });
    }
};

// Update user view preferences
const updatePreferences = async (req, res) => {
    try {
        const { preferences } = req.body;
        if (!preferences || typeof preferences !== 'object') {
            return res.status(400).json({ message: 'Invalid preferences format' });
        }

        const validKeys = ['leadsView', 'opportunitiesView', 'tasksView'];
        const validValues = ['list', 'kanban'];

        for (const key of validKeys) {
            if (preferences[key] && !validValues.includes(preferences[key])) {
                return res.status(400).json({ message: `Invalid value for ${key}` });
            }
        }

        const updated = await prisma.user.update({
            where: { id: req.user.id },
            data: { preferences: preferences },
            select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
                preferences: true,
            },
        });

        res.json({ message: 'Preferences updated', user: updated });
    } catch (error) {
        console.error('Update preferences error:', error);
        res.status(500).json({ message: 'Failed to update preferences' });
    }
};

module.exports = {
    register,
    login,
    getMe,
    logout,
    forgotPassword,
    resetPassword,
    refreshToken,
    verifyEmail,
    resendVerificationEmail,
    updatePreferences
};
