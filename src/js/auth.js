import {
  signInWithEmailAndPassword
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

import {
  doc,
  getDoc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

import { auth, db } from "./firebase-config.js";

const loginForm = document.getElementById("login-form");

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  try {
    const result = await signInWithEmailAndPassword(
      auth,
      email,
      password
    );

    const userRef = doc(db, "users", result.user.uid);
    const userSnapshot = await getDoc(userRef);

    if (!userSnapshot.exists()) {
      alert("Профиль пользователя не найден.");
      return;
    }

    const role = userSnapshot.data().role;

    if (role === "admin") {
      window.location.href = "/admin.html";
    } else {
      window.location.href = "/index.html";
    }
  } catch (error) {
    console.error("Ошибка входа:", error);
    alert("Не удалось войти. Проверьте email и пароль.");
  }
});