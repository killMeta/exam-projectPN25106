import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { auth, db } from "./firebase-config.js";

const messageEl = document.querySelector("#auth-message");
const passwordInput = document.querySelector("#password");
const togglePasswordBtn = document.querySelector("#toggle-password");

function showMessage(message) {
  if (!messageEl) return;
  messageEl.textContent = message;
  messageEl.classList.remove("hidden");
}

function hideMessage() {
  if (!messageEl) return;
  messageEl.textContent = "";
  messageEl.classList.add("hidden");
}

function getAuthErrorMessage(code) {
  const messages = {
    "auth/email-already-in-use": "Пользователь с таким email уже зарегистрирован.",
    "auth/invalid-credential": "Неверный email или пароль.",
    "auth/wrong-password": "Неверный email или пароль.",
    "auth/user-not-found": "Пользователь не найден.",
    "auth/weak-password": "Пароль должен содержать минимум 6 символов.",
    "auth/invalid-email": "Введите корректный email.",
    "auth/network-request-failed": "Проверьте подключение к интернету.",
    "auth/too-many-requests": "Слишком много попыток. Попробуйте позже."
  };
  return messages[code] || "Не удалось выполнить операцию. Попробуйте ещё раз.";
}

togglePasswordBtn?.addEventListener("click", () => {
  if (!passwordInput) return;
  const isHidden = passwordInput.type === "password";
  passwordInput.type = isHidden ? "text" : "password";
  togglePasswordBtn.textContent = isHidden ? "Скрыть" : "Показать";
  togglePasswordBtn.setAttribute("aria-pressed", String(isHidden));
});

const registerForm = document.querySelector("#register-form");
registerForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  hideMessage();

  const email = registerForm.email.value.trim();
  const password = registerForm.password.value;
  const submitBtn = registerForm.querySelector('button[type="submit"]');
  submitBtn.disabled = true;

  try {
    const { user } = await createUserWithEmailAndPassword(auth, email, password);
    await setDoc(doc(db, "users", user.uid), {
      email: user.email,
      role: "user",
      createdAt: new Date().toISOString()
    });
    await signOut(auth);
    window.location.href = "./index.html?registered=1";
  } catch (error) {
    showMessage(getAuthErrorMessage(error.code));
  } finally {
    submitBtn.disabled = false;
  }
});

const loginForm = document.querySelector("#login-form");
loginForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  hideMessage();

  const email = loginForm.email.value.trim();
  const password = loginForm.password.value;
  const submitBtn = loginForm.querySelector('button[type="submit"]');
  submitBtn.disabled = true;

  try {
    const { user } = await signInWithEmailAndPassword(auth, email, password);
    const userSnap = await getDoc(doc(db, "users", user.uid));

    if (userSnap.exists() && userSnap.data().role === "admin") {
      window.location.href = "./admin.html";
      return;
    }

    await signOut(auth);
    showMessage("Нет доступа. Войти могут только администраторы.");
  } catch (error) {
    showMessage(getAuthErrorMessage(error.code));
  } finally {
    submitBtn.disabled = false;
  }
});

if (loginForm && new URLSearchParams(window.location.search).has("registered")) {
  showMessage("Регистрация прошла успешно. Теперь войдите в систему.");
  messageEl.classList.remove("text-danger", "bg-danger/10", "border-danger");
  messageEl.classList.add("text-success", "bg-success/10", "border-success");
}
