#!/bin/bash

cd /var/app/current
npm run prisma:generate
npx prisma migrate deploy
