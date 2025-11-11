document.addEventListener('DOMContentLoaded',()=>{const y=document.getElementById('year');if(y) y.textContent=new Date().getFullYear();});

const loginForm = document.getElementById('loginForm');
if (loginForm) {
    loginForm.addEventListener('submit', function (e) {
        e.preventDefault();
        fetch('/users/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                username: document.getElementById('username').value,
                password: document.getElementById('password').value
            })
        }).then(response => response.json())
            .then(data => {
                if (data.message) {
                    alert(data.message);
                    window.location.href = data.redirectUrl;
                } else {
                    alert('Login failed. Please try again.');
                }
            }).catch(error => {
            console.error('Error: ', error);
            alert('There was an issue with the login. Please try again.');
        });
    });
}

const registerForm = document.getElementById('registerForm');
if (registerForm) {
    registerForm.addEventListener('submit', function (e) {
        e.preventDefault();
        const password = document.getElementById('password').value;
        const passwordRepeat = document.getElementById('password-repeat').value;

        if (password !== passwordRepeat) {
            alert('Passwords do not match!');
            return;
        }

        const formData = new FormData(registerForm);
        const data = Object.fromEntries(formData.entries());

        fetch('/users/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data),
        })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    alert('Registration successful!');
                    window.location.href = '/login/login.html';
                } else {
                    alert(data.message || 'Registration failed.');
                }
            })
            .catch(error => {
                console.error('Error:', error);
                alert('An error occurred during registration.');
            });
    });
}

if (window.location.pathname === '/account.html') {
    fetch('/users/account')
        .then(response => response.json())
        .then(data => {
            if (data.username && data.email) {
                document.getElementById('account-username').textContent = data.username;
                document.getElementById('account-email').textContent = data.email;
            } else {
                alert('Failed to load account information.');
                window.location.href = '/login/login.html'; // Redirect to login if not logged in or data missing
            }
        })
        .catch(error => {
            console.error('Error fetching account data:', error);
            alert('Error loading account information.');
            window.location.href = '/login/login.html'; // Redirect to login on error
        });

    document.getElementById('logout-button').addEventListener('click', function() {
        fetch('/users/logout', {
            method: 'POST'
        })
            .then(response => response.json())
            .then(data => {
                if (data.message) {
                    alert(data.message);
                    window.location.href = '/login/login.html'; // Redirect to login after logout
                } else {
                    alert('Logout failed.');
                }
            })
            .catch(error => {
                console.error('Error during logout:', error);
                alert('Error during logout.');
            });
    });

    const editButton = document.getElementById('edit-button');
    const saveButton = document.getElementById('save-button');
    const inputFields = document.querySelectorAll('.account-info-section input, .user-details-section input');

    editButton.addEventListener('click', function() {
        const isEditing = editButton.textContent === 'Edit';
        inputFields.forEach(field => {
            field.readOnly = !isEditing;
        });

        if (isEditing) {
            editButton.textContent = 'Cancel';
            saveButton.style.display = 'inline-block';
        } else {
            // save the data to the backend here
            // for now just reverting the state
            editButton.textContent = 'Edit';
            saveButton.style.display = 'none';
        }
    });

    saveButton.addEventListener('click', function() {
        // collect the data from inputFields
        // send to backend to update the user's information
        // just reverting the state atm
        inputFields.forEach(field => {
            field.readOnly = true;
        });
        editButton.textContent = 'Edit';
        saveButton.style.display = 'none';
        alert('Account information saved!'); // Placeholder for actual save confirmation
    });
}

// Forgot Password Form
const forgotPasswordForm = document.getElementById('forgot-password-form');
if (forgotPasswordForm) {
    forgotPasswordForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('email').value;

        try {
            const response = await fetch('/users/forgot-password', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ email }),
            });

            const data = await response.json();

            if (response.ok) {
                alert(data.message);
            } else {
                alert(data.message || 'Failed to send password reset email.');
            }
        } catch (error) {
            console.error('Error:', error);
            alert('An error occurred. Please try again later.');
        }
    });
}

// Reset Password Form
const resetPasswordForm = document.getElementById('reset-password-form');
if (resetPasswordForm) {
    resetPasswordForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const newPassword = document.getElementById('new-password').value;
        const confirmPassword = document.getElementById('confirm-password').value;

        if (newPassword !== confirmPassword) {
            alert('Passwords do not match!');
            return;
        }

        // Extract token from URL
        const urlParams = new URLSearchParams(window.location.search);
        const token = urlParams.get('token');

        if (!token) {
            alert('Password reset token not found.');
            return;
        }

        try {
            const response = await fetch('/users/reset-password', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ token, newPassword }),
            });

            const data = await response.json();

            if (response.ok) {
                alert(data.message);
                window.location.href = '/login/login.html'; // Redirect to login after successful reset
            } else {
                alert(data.message || 'Failed to reset password.');
            }
        } catch (error) {
            console.error('Error:', error);
            alert('An error occurred. Please try again later.');
        }
    });
}

// Toggle Password Visibility
document.querySelectorAll('.toggle-password').forEach(toggle => {
    const targetId = toggle.dataset.target;
    const passwordInput = document.getElementById(targetId);
    if (passwordInput) {
        toggle.addEventListener('click', () => {
            if (passwordInput.type === 'password') {
                passwordInput.type = 'text';
                toggle.textContent = '🙉'; // Change icon to hidden
            } else {
                passwordInput.type = 'password';
                toggle.textContent = '🙉🙈'; // Change icon to visible
            }
        });
    }
});

