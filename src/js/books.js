import { onAuthStateChanged, signOut } from "firebase/auth";
import {
  addDoc, collection, deleteDoc, doc, getDocs, updateDoc
} from "firebase/firestore";
import { auth, db } from "./firebase-config.js";

const tableBody = document.querySelector("#books-list");
const form = document.querySelector("#book-form");
const messageEl = document.querySelector("#admin-message");
const logoutBtn = document.querySelector("#logout-btn");
const adminEmail = document.querySelector("#admin-email");

function showMessage(message, isError = false) {
  if (!messageEl) return;
  messageEl.textContent = message;
  messageEl.classList.remove("hidden", "text-danger", "text-success");
  messageEl.classList.add(isError ? "text-danger" : "text-success");
}

async function checkAdmin(user) {
  if (!user) {
    window.location.href = "./index.html";
    return false;
  }

  const { getDoc } = await import("firebase/firestore");
  const userSnap = await getDoc(doc(db, "users", user.uid));
  if (!userSnap.exists() || userSnap.data().role !== "admin") {
    await signOut(auth);
    window.location.href = "./index.html";
    return false;
  }

  if (adminEmail) adminEmail.textContent = user.email || "";
  return true;
}

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

async function loadBooks() {
  tableBody.innerHTML = '<tr><td colspan="5" class="p-5 text-center text-gray-500">Загрузка...</td></tr>';
  try {
    const snapshot = await getDocs(collection(db, "books"));
    if (snapshot.empty) {
      tableBody.innerHTML = '<tr><td colspan="5" class="p-5 text-center text-gray-500">Книг пока нет. Добавьте первую книгу.</td></tr>';
      return;
    }

    tableBody.innerHTML = "";
    snapshot.forEach((bookDoc) => {
      const book = bookDoc.data();
      const row = document.createElement("tr");
      row.className = "border-t border-accent";
      row.innerHTML = `
        <td class="p-3"><input class="book-title w-full rounded border border-accent p-2" value="${escapeHtml(book.title)}" aria-label="Название"></td>
        <td class="p-3"><input class="book-author w-full rounded border border-accent p-2" value="${escapeHtml(book.author)}" aria-label="Автор"></td>
        <td class="p-3"><input class="book-year w-24 rounded border border-accent p-2" type="number" min="0" max="2100" value="${escapeHtml(book.year)}" aria-label="Год"></td>
        <td class="p-3"><input class="book-genre w-full rounded border border-accent p-2" value="${escapeHtml(book.genre)}" aria-label="Жанр"></td>
        <td class="p-3 whitespace-nowrap">
          <button class="save-btn rounded bg-primary px-3 py-2 text-white hover:brightness-90">✓ Сохранить</button>
          <button class="delete-btn ml-1 rounded bg-danger px-3 py-2 text-white hover:brightness-90">Удалить</button>
        </td>`;
      row.querySelector(".save-btn").addEventListener("click", async () => {
        const updated = {
          title: row.querySelector(".book-title").value.trim(),
          author: row.querySelector(".book-author").value.trim(),
          year: Number(row.querySelector(".book-year").value),
          genre: row.querySelector(".book-genre").value.trim()
        };
        if (!updated.title || !updated.author || !updated.genre || !updated.year) {
          showMessage("Заполните все поля книги.", true);
          return;
        }
        try {
          await updateDoc(doc(db, "books", bookDoc.id), updated);
          showMessage("Изменения сохранены.");
          await loadBooks();
        } catch (error) {
          showMessage("Не удалось сохранить изменения: " + error.message, true);
        }
      });

      row.querySelector(".delete-btn").addEventListener("click", async () => {
        if (!confirm(`Удалить книгу «${book.title}»?`)) return;
        try {
          await deleteDoc(doc(db, "books", bookDoc.id));
          showMessage("Книга удалена.");
          await loadBooks();
        } catch (error) {
          showMessage("Не удалось удалить книгу: " + error.message, true);
        }
      });
      tableBody.appendChild(row);
    });
  } catch (error) {
    showMessage("Ошибка загрузки книг. Проверьте права Firestore: " + error.message, true);
    tableBody.innerHTML = '<tr><td colspan="5" class="p-5 text-center">Не удалось загрузить список.</td></tr>';
  }
}

form?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const book = {
    title: form.title.value.trim(),
    author: form.author.value.trim(),
    year: Number(form.year.value),
    genre: form.genre.value.trim()
  };

  if (!book.title || !book.author || !book.year || !book.genre) {
    showMessage("Заполните все поля.", true);
    return;
  }

  const submitBtn = form.querySelector('button[type="submit"]');
  submitBtn.disabled = true;
  try {
    await addDoc(collection(db, "books"), book);
    form.reset();
    showMessage("Книга успешно добавлена.");
    await loadBooks();
  } catch (error) {
    showMessage("Не удалось добавить книгу: " + error.message, true);
  } finally {
    submitBtn.disabled = false;
  }
});

logoutBtn?.addEventListener("click", async () => {
  await signOut(auth);
  window.location.href = "./index.html";
});

onAuthStateChanged(auth, async (user) => {
  try {
    if (await checkAdmin(user)) await loadBooks();
  } catch (error) {
    showMessage("Ошибка проверки доступа: " + error.message, true);
    await signOut(auth);
    window.location.href = "./index.html";
  }
});
