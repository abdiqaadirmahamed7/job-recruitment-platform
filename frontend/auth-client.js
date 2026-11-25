
const AUTH_URL = "http://localhost:5000/api/auth";

// LOGIN
const loginForm = document.getElementById("loginForm");

if (loginForm) {
    loginForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const message = document.getElementById("authMessage");

        const button = loginForm.querySelector("button");

        const loginData = {
            email: document.getElementById("email").value.trim(),
            password: document.getElementById("password").value
        };

        button.disabled = true;
        button.textContent = "Signing in...";

        try {
            const response = await fetch(`${AUTH_URL}/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(loginData)
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message);
            }

            // Store token for this browser tab's session
            sessionStorage.setItem("employerToken", result.token);

            sessionStorage.setItem(
                "employer",
                JSON.stringify(result.employer)
            );

            message.textContent = "Login successful!";
            message.style.color = "green";

            window.location.href = "employer.html";

        } catch (error) {
            message.textContent = error.message;
            message.style.color = "red";

        } finally {
            button.disabled = false;
            button.textContent = "Sign In";
        }
    });
}

// REGISTRATION
const registerForm = document.getElementById("registerForm");

if (registerForm) {
    registerForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const message = document.getElementById("authMessage");

        const button = registerForm.querySelector("button");

        const registrationData = {
            company_name: document.getElementById("companyName").value.trim(),
            email: document.getElementById("email").value.trim(),
            password: document.getElementById("password").value
        };

        button.disabled = true;
        button.textContent = "Creating account...";

        try {
            const response = await fetch(`${AUTH_URL}/register`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(registrationData)
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message);
            }

            message.textContent =
                "Registration successful! Please sign in.";

            message.style.color = "green";

            registerForm.reset();

            setTimeout(() => {
                window.location.href = "login.html";
            }, 1200);

        } catch (error) {
            message.textContent = error.message;
            message.style.color = "red";

        } finally {
            button.disabled = false;
            button.textContent = "Create Account";
        }
    });
}
