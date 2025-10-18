# ---- Base Stage ----
# Use a specific Node.js version for reproducibility
FROM node:18-alpine AS base

# Set the working directory
WORKDIR /usr/src/app

# Copy package.json and package-lock.json
COPY package*.json ./

# ---- Dependencies Stage ----
# Install production dependencies only
FROM base AS dependencies
RUN npm ci --only=production

# ---- Build Stage ----
# If you have a build step (e.g., for a frontend), you would do it here.
# For a simple Node.js backend, you might not need this.

# ---- Production Stage ----
# Use a lean, secure base image for the final image
FROM node:18-alpine AS production

WORKDIR /usr/src/app

# Copy the production dependencies from the 'dependencies' stage
COPY --from=dependencies /usr/src/app/node_modules ./node_modules

# Copy the rest of your application code
COPY . .

# Set a non-root user for better security
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
USER appuser

# Expose the port your application will run on
# Make sure your app listens on this port OR process.env.PORT
EXPOSE 8080

# Define the command to run your application
# IMPORTANT: Update "server.js" to your actual entry file (e.g., "src/index.js")
CMD [ "node", "src/index.js" ]
