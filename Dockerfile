# Use a specific, stable version of Node.js on a lean OS
FROM node:18-alpine

# Set the working directory inside the container
WORKDIR /usr/src/app

#
# --- THIS IS THE FIX ---
# Install system build tools (python3, make, g++) needed for
# compiling native Node.js addons during 'npm ci'
#
RUN apk add --no-cache python3 make g++

# Copy the package manifests
COPY package*.json ./

# 1. Install ALL dependencies (including dev)
# This will now succeed because the build tools are present
RUN npm ci

# Copy the rest of your application code
COPY . .

# 2. Now that Prisma is installed, run the generate command
RUN npx prisma generate

# 3. Clean up by removing the development dependencies
RUN npm prune --production

# Expose the port your application will run on
EXPOSE 3000

# Define the command to start your application
CMD [ "node", "src/index.js" ]
