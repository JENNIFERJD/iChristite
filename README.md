# Caprae Capital - InterviewPro

InterviewPro is a lightweight, self-hosted video interview platform. It provides an admin dashboard for creating and managing interviews and a simple, clean portal for candidates to record their responses.

## Features

*   **Admin Dashboard**: Create, view, and manage video interviews.
*   **Candidate Portal**: A unique, one-time link for candidates to record and submit video answers.
*   **Dynamic Question Flow**: Present multiple video questions in sequence.
*   **Local Storage Based**: Operates without needing a complex database setup.
*   **Video Upload**: Supports uploading recorded answers directly to a backend.

## Project Structure

Based on your provided image, the project is organized as follows:
/
├── server/ # Backend server logic
├── src/ # Potentially frontend source files or build output
├── uploads/ # Directory for storing uploaded recordings (ignored by Git)
├── .env # Environment variables (ignored by Git)
├── .gitignore # Specifies files for Git to ignore
├── get-refresh-token.js # Utility script for auth tokens
├── index.html # Admin portal entry point
├── package.json # Project dependencies and scripts
├── scripts.js # Main JavaScript for the admin and candidate portals
├── src.index.js # Main backend server entry point
└── temp.html # Candidate portal entry point


### Installation & Setup

1.  **Clone the repository**
    (Replace with your actual repository URL after you create it)
    ```
    git clone https://github.com/your-username/your-repository-name.git
    cd your-repository-name
    ```

2.  **Install dependencies**
    This will install all the necessary packages listed in your `package.json` file.
    ```
    npm install
    ```

3.  **Set up environment variables**
    Create a new file named `.env` in the root of the project. This file will hold your secret keys and configuration.
    ```
    # Example .env file content (use your actual credentials)
    GOOGLE_CLIENT_ID=your_google_client_id
    GOOGLE_CLIENT_SECRET=your_google_client_secret
    REDIRECT_URI=http://localhost:8080/oauth2callback
    ```

### Running the Application

1.  **Start the backend server**
    Run the following command from the project's root directory:
    ```
    node src/index.js
    ```
    You should see a confirmation in your terminal that the server is running.

2.  **Open the application in your browser**
    *   To access the **Admin Portal**, open the `index.html` file in your browser.
    *   To access the **Candidate Portal**, open the `candidate.html` file. Note that this page typically requires a unique interview token in the URL to function correctly (e.g., `file:///path/to/project/candidate.html?token=your_generated_token`).

---
