# exchangeo

`exchangeo` is a **currency conversion tool** featuring a user-friendly frontend interface and a backend email service. The backend is designed to send custom alerts (set by users) to designated email addresses.

![](https://github.com/i0Ek3/exchangeo/blob/main/assets/images/exchangeo.jpg)

## Prerequisites

Before using this project, ensure you have the following installed:

- Node.js (v14+ recommended)

- npm (v6+)/yarn (v1.22+)

- Git



## Quick Start

### 1 Clone the Repository

```bash
git clone git@github.com/i0Ek3/exchangeo
cd exchangeo
```

### 2 Install Dependencies

Install root-level dependencies (for concurrent running) and sub-project dependencies:

```bash
# Install root dependencies (e.g., concurrently)
npm install

# Install backend dependencies
cd email-backend
npm install

# Install frontend dependencies
cd ../frontend
npm install

# Return to root directory
cd ..
```

### 3 Configure Environment Variables​

Create .env files in the root/backend/frontend directories (as needed) to store sensitive configuration:

```bash
PORT=3001

# Go to the resend homepage to apply for your own API key
RESEND_API_KEY=your_resend_service_api_key
```

### 4 Run

```bash
npm start
```



## License

MIT.