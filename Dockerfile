# Use a specific, stable version of Node.js on a lean OS
FROM node:18-alpine

# Set the working directory inside the container
WORKDIR /usr/src/app

# Copy the package manifests
COPY package*.json ./

# 1. Install ALL dependencies (including dev) to make the Prisma CLI available
RUN npm ci

# Copy the rest of your application code
COPY . .

# 2. Now that Prisma is installed, run the generate command
# This reads your schema.prisma file and creates the client
RUN npx prisma generate

# 3. Clean up by removing the development dependencies
RUN npm prune --production

# Expose the port your application will run on
EXPOSE 8080

# Define the command to start your application
# Ensure 'src/index.js' is your correct entry point file
CMD [ "node", "src/index.js" ]
