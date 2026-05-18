import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, doc, setDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyCiuq5jB6tv7dstYL4KR1c4Te6URSOGduI",
    authDomain: "onlineshopapp-d505c.firebaseapp.com",
    projectId: "onlineshopapp-d505c",
    storageBucket: "onlineshopapp-d505c.firebasestorage.app",
    messagingSenderId: "515494348216",
    appId: "1:515494348216:web:275a91d7405329bea57b4d"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const ADMIN_EMAIL = "admin@add2bag.com"; 
let isSignUp = false;

// --- 1. UI Toggle Logic (Login vs Sign Up vs Password Reset) ---
document.getElementById('toggle-auth').addEventListener('click', () => {
    isSignUp = !isSignUp;
    document.getElementById('form-title').innerText = isSignUp ? "Create an Account" : "Sign In to Add2Bag";
    document.getElementById('auth-btn').innerText = isSignUp ? "Request OTP & Register" : "Request OTP & Login";
    document.getElementById('toggle-auth').innerText = isSignUp ? "Already have an account? Sign In" : "New user? Create account";
    document.getElementById('signup-fields').style.display = isSignUp ? "block" : "none";
    document.getElementById('forgot-pw-link').style.display = isSignUp ? "none" : "block";
});

document.getElementById('forgot-pw-link').addEventListener('click', () => {
    document.getElementById('form-section').style.display = 'none';
    document.getElementById('reset-section').style.display = 'block';
});

document.getElementById('back-to-login-btn').addEventListener('click', () => {
    document.getElementById('reset-section').style.display = 'none';
    document.getElementById('form-section').style.display = 'block';
});

// --- 2. Send Password Reset Email Logic ---
document.getElementById('send-reset-btn').addEventListener('click', async () => {
    const email = document.getElementById('reset-email').value.trim();
    if(!email) return alert("Please enter your email to reset your password.");
    try {
        await sendPasswordResetEmail(auth, email);
        alert("Password reset email sent! Please check your inbox.");
        document.getElementById('back-to-login-btn').click(); 
    } catch(error) { 
        alert("Error: " + error.message); 
    }
});

// --- 3. First Button: Authenticate FIRST, then show OTP ---
document.getElementById('auth-btn').addEventListener('click', async () => {
    const email = document.getElementById('auth-email').value.trim();
    const password = document.getElementById('auth-password').value.trim();
    
    if (!email || !password) return alert("Email and Password are required!");
    if (isSignUp && (!document.getElementById('auth-name').value.trim() || !document.getElementById('auth-phone').value.trim())) {
        return alert("Name and Phone number are required for registration!");
    }
    if (isSignUp && password.length < 6) return alert("Password must be at least 6 characters.");
    
    // Change button text to show loading
    document.getElementById('auth-btn').innerText = "Checking Credentials...";
    
    try {
        // THE FIX: We check Firebase right here on the first button!
        if (isSignUp) {
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            await setDoc(doc(db, "users", userCredential.user.uid), {
                email: email,
                name: document.getElementById('auth-name').value.trim(),
                phone: document.getElementById('auth-phone').value.trim(),
                creditLimit: 1000 
            });
        } else {
            await signInWithEmailAndPassword(auth, email, password);
        }
        
        // If the code reaches here, the password was correct! Now we show the OTP screen.
        document.getElementById('form-section').style.display = 'none';
        document.getElementById('otp-section').style.display = 'block';
        
    } catch (error) {
        // If the password is wrong, it instantly throws an error here before showing the OTP screen.
        let msg = error.message;
        if (error.code === 'auth/invalid-credential') msg = "Incorrect email or password.";
        if (error.code === 'auth/email-already-in-use') msg = "An account already exists with this email.";
        alert("Authentication Failed: " + msg);
    }
    
    // Reset button text
    document.getElementById('auth-btn').innerText = isSignUp ? "Request OTP & Register" : "Request OTP & Login";
});

// Auto-advance OTP boxes
const otpInputs = document.querySelectorAll('#otp-inputs input');
otpInputs.forEach((input, index) => {
    input.addEventListener('keyup', (e) => {
        if (e.key >= 0 && e.key <= 9 && index < 5) otpInputs[index + 1].focus();
        if (e.key === 'Backspace' && index > 0) otpInputs[index - 1].focus();
    });
});

// --- 4. Second Button: Verify Dummy OTP and Redirect ---
document.getElementById('verify-otp-btn').addEventListener('click', () => {
    const otpFilled = Array.from(otpInputs).every(input => input.value !== '');
    if (!otpFilled) return document.getElementById('otp-error').style.display = 'block';
    
    document.getElementById('verify-otp-btn').innerText = "Logging in...";
    const email = document.getElementById('auth-email').value.trim();

    // Route to proper page based on RBAC rules since Firebase already confirmed they are valid
    if (email === ADMIN_EMAIL) {
        window.location.href = "admin.html"; 
    } else {
        window.location.href = "catalog.html"; 
    }
});