import {
  collection,
  addDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  doc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

import {
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

import { auth, db } from "./firebase-config.js";

const booksCollection = collection(db, "books");

const form = document.getElementById("book-form");
const tbody = document.getElementById("books-tbody");
const message = document.getElementById("books-message");
const logoutButton = document.getElementById("logout-btn");
const submitButton = document.getElementById("submit-btn");

let books = [];
let editingId = null;

function showMessage(text, isError = false) {
  message.textContent = text;
  message.className = isError
    ? "mt-3 text-sm text-red-600"
    : "mt-3 text-sm text-green-600";
}

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = "/index.html";
    return;
  }

  try {
    const userRef = doc(db, "users", user.uid);
    const userSnapshot = await getDocs(
      collection(db, "users")
    );

    const { getDoc } = await import(
      "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js"
    );

    const profile = await getDoc(userRef);

    if (!profile.exists() || profile.data().role !== "admin") {
      window.location.href = "/index.html";
      return;
    }

    await loadBooks();
  } catch (error) {
    console.error("Ошибка проверки доступа:", error);
    showMessage("Не удалось проверить права доступа.", true);
  }
});


async function loadBooks() {
  try {
    const snapshot = await getDocs(booksCollection);

    books = snapshot.docs.map((item) => ({
      id: item.id,
      ...item.data()
    }));

    renderBooks();
  } catch (error) {
    console.error("Ошибка загрузки книг:", error);
    showMessage("Не удалось загрузить список книг.", true);
  }
}

function renderBooks() {
  tbody.replaceChildren();

  books.forEach((book) => {
    const row = document.createElement("tr");

    if (editingId === book.id) {
      renderEditRow(row, book);
    } else {
      renderNormalRow(row, book);
    }

    tbody.appendChild(row);
  });
}


function renderNormalRow(row, book) {
  [book.title, book.author, book.year, book.genre].forEach((value) => {
    const cell = document.createElement("td");
    cell.className = "border p-2";
    cell.textContent = String(value ?? "");
    row.appendChild(cell);
  });

  const actionsCell = document.createElement("td");
  actionsCell.className = "border p-2";

  const editButton = document.createElement("button");
  editButton.textContent = "Изменить";
  editButton.className = "bg-yellow-500 text-white px-3 py-1 rounded mr-2";

  editButton.addEventListener("click", () => {
    editingId = book.id;
    renderBooks();
  });

  const deleteButton = document.createElement("button");
  deleteButton.textContent = "Удалить";
  deleteButton.className = "bg-red-600 text-white px-3 py-1 rounded";

  deleteButton.addEventListener("click", () => {
    removeBook(book.id);
  });

  actionsCell.append(editButton, deleteButton);
  row.appendChild(actionsCell);
}

// Строка в режиме редактирования
function renderEditRow(row, book) {
  const fields = ["title", "author", "year", "genre"];
  const inputs = {};

  fields.forEach((field) => {
    const cell = document.createElement("td");
    cell.className = "border p-2";

    const input = document.createElement("input");
    input.className = "border p-1 w-full rounded";
    input.value = book[field] ?? "";
    input.type = field === "year" ? "number" : "text";

    inputs[field] = input;
    cell.appendChild(input);
    row.appendChild(cell);
  });

  const actionsCell = document.createElement("td");
  actionsCell.className = "border p-2";

  const saveButton = document.createElement("button");
  saveButton.textContent = "✓";
  saveButton.title = "Сохранить";
  saveButton.className = "bg-green-600 text-white px-3 py-1 rounded mr-2";

  saveButton.addEventListener("click", async () => {
    const updatedBook = {
      title: inputs.title.value.trim(),
      author: inputs.author.value.trim(),
      year: Number(inputs.year.value),
      genre: inputs.genre.value.trim()
    };

    if (
      !updatedBook.title ||
      !updatedBook.author ||
      !updatedBook.genre ||
      !Number.isInteger(updatedBook.year) ||
      updatedBook.year < 1
    ) {
      showMessage("Заполните все поля корректно.", true);
      return;
    }

    try {
      await updateDoc(doc(db, "books", book.id), updatedBook);

      editingId = null;
      showMessage("Книга успешно изменена.");
      await loadBooks();
    } catch (error) {
      console.error("Ошибка изменения книги:", error);
      showMessage("Не удалось изменить книгу.", true);
    }
  });

  const cancelButton = document.createElement("button");
  cancelButton.textContent = "Отмена";
  cancelButton.className = "bg-gray-500 text-white px-3 py-1 rounded";

  cancelButton.addEventListener("click", () => {
    editingId = null;
    renderBooks();
  });

  actionsCell.append(saveButton, cancelButton);
  row.appendChild(actionsCell);
}


form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const newBook = {
    title: document.getElementById("title").value.trim(),
    author: document.getElementById("author").value.trim(),
    year: Number(document.getElementById("year").value),
    genre: document.getElementById("genre").value.trim()
  };

  if (
    !newBook.title ||
    !newBook.author ||
    !newBook.genre ||
    !Number.isInteger(newBook.year) ||
    newBook.year < 1
  ) {
    showMessage("Заполните все поля корректно.", true);
    return;
  }

  try {
    await addDoc(booksCollection, newBook);

    form.reset();
    showMessage("Книга успешно добавлена.");
    await loadBooks();
  } catch (error) {
    console.error("Ошибка добавления книги:", error);
    showMessage("Не удалось добавить книгу.", true);
  }
});


async function removeBook(id) {
  const confirmed = window.confirm(
    "Вы действительно хотите удалить эту книгу?"
  );

  if (!confirmed) return;

  try {
    await deleteDoc(doc(db, "books", id));
    showMessage("Книга удалена.");
    await loadBooks();
  } catch (error) {
    console.error("Ошибка удаления книги:", error);
    showMessage("Не удалось удалить книгу.", true);
  }
}


logoutButton.addEventListener("click", async () => {
  try {
    await signOut(auth);
    window.location.href = "/index.html";
  } catch (error) {
    console.error("Ошибка выхода:", error);
    showMessage("Не удалось выйти из аккаунта.", true);
  }
});