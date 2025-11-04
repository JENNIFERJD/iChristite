# --- THIS IS THE FIX ---
# Switch from the minimal 'alpine' image to the full-featured Debian-based image.
# This includes all necessary build tools and system libraries out-of-the-box.
FROM node:18

# Set the working directory inside the container
WORKDIR /usr/src/app

# Copy the package manifests
COPY package*.json ./

# 1. Install ALL dependencies
# Switched to 'npm install' as 'npm ci' is persistently failing.
# This is more flexible and will resolve dependencies from package.json.
RUN npm install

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


