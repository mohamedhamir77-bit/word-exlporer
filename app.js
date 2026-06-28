const wordInput = document.getElementById("wordInput");
const searchBtn = document.getElementById("searchBtn");
const statusText = document.getElementById("status");
const resultCard = document.getElementById("resultCard");
const wordTitle = document.getElementById("wordTitle");
const phonetic = document.getElementById("phonetic");
const partOfSpeech = document.getElementById("partOfSpeech");
const definition = document.getElementById("definition");
const exampleLine = document.getElementById("exampleLine");
const synonymBox = document.getElementById("synonymBox");
const antonymBox = document.getElementById("antonymBox");
const ownSentence = document.getElementById("ownSentence");
const notes = document.getElementById("notes");
const saveBtn = document.getElementById("saveBtn");
const savedList = document.getElementById("savedList");
const wordCount = document.getElementById("wordCount");
const filterInput = document.getElementById("filterInput");
const azButtons = document.getElementById("azButtons");
const audioBtn = document.getElementById("audioBtn");

let currentWord = null;
let currentAudio = "";
let activeLetter = "All";

function getSavedWords() {
  return JSON.parse(localStorage.getItem("wordExplorerWords") || "[]");
}

function setSavedWords(words) {
  localStorage.setItem("wordExplorerWords", JSON.stringify(words));
}

function cleanWord(word) {
  return word.trim().toLowerCase();
}

async function searchWord() {
  const word = cleanWord(wordInput.value);
  if (!word) {
    statusText.textContent = "Please type a word first.";
    return;
  }

  statusText.textContent = "Searching...";
  resultCard.classList.add("hidden");

  try {
    const response = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`);
    if (!response.ok) throw new Error("Word not found");

    const data = await response.json();
    const entry = data[0];

    const meaning = entry.meanings?.[0];
    const firstDefinition = meaning?.definitions?.[0];

    const synonyms = [
      ...(meaning?.synonyms || []),
      ...(firstDefinition?.synonyms || [])
    ];

    const antonyms = [
      ...(meaning?.antonyms || []),
      ...(firstDefinition?.antonyms || [])
    ];

    const audio = entry.phonetics?.find(p => p.audio)?.audio || "";

    currentWord = {
      word: entry.word,
      phonetic: entry.phonetic || entry.phonetics?.find(p => p.text)?.text || "",
      partOfSpeech: meaning?.partOfSpeech || "Not listed",
      definition: firstDefinition?.definition || "No definition found.",
      example: firstDefinition?.example || "",
      synonyms: [...new Set(synonyms)].slice(0, 8),
      antonyms: [...new Set(antonyms)].slice(0, 8),
      ownSentence: "",
      notes: "",
      savedAt: new Date().toISOString()
    };

    currentAudio = audio;
    showResult(currentWord);
    statusText.textContent = "";
  } catch (error) {
    statusText.textContent = "Sorry, I could not find that word. Check spelling or try another word.";
  }
}

function showResult(item) {
  wordTitle.textContent = capitalise(item.word);
  phonetic.textContent = item.phonetic;
  partOfSpeech.textContent = item.partOfSpeech;
  definition.textContent = item.definition;

  exampleLine.innerHTML = item.example
    ? `<strong>Example:</strong> ${item.example}`
    : `<strong>Example:</strong> No example found. Write your own below.`;

  synonymBox.innerHTML = item.synonyms.length
    ? `<strong>Synonyms:</strong><br>${item.synonyms.map(s => `<span class="tag syn">${s}</span>`).join("")}`
    : `<strong>Synonyms:</strong> none found`;

  antonymBox.innerHTML = item.antonyms.length
    ? `<strong>Antonyms:</strong><br>${item.antonyms.map(a => `<span class="tag ant">${a}</span>`).join("")}`
    : `<strong>Antonyms:</strong> none found`;

  ownSentence.value = item.ownSentence || "";
  notes.value = item.notes || "";

  if (currentAudio) {
    audioBtn.classList.remove("hidden");
  } else {
    audioBtn.classList.add("hidden");
  }

  resultCard.classList.remove("hidden");
}

function saveCurrentWord() {
  if (!currentWord) return;

  const words = getSavedWords();
  const savedWord = {
    ...currentWord,
    ownSentence: ownSentence.value.trim(),
    notes: notes.value.trim(),
    savedAt: new Date().toISOString()
  };

  const existingIndex = words.findIndex(w => w.word.toLowerCase() === savedWord.word.toLowerCase());

  if (existingIndex >= 0) {
    words[existingIndex] = savedWord;
  } else {
    words.push(savedWord);
  }

  setSavedWords(words);
  renderSavedWords();
  statusText.textContent = `"${capitalise(savedWord.word)}" saved to My Dictionary.`;
}

function renderSavedWords() {
  const words = getSavedWords()
    .sort((a, b) => a.word.localeCompare(b.word));

  const filter = filterInput.value.trim().toLowerCase();

  const filtered = words.filter(item => {
    const matchesSearch =
      item.word.toLowerCase().includes(filter) ||
      item.definition.toLowerCase().includes(filter);

    const matchesLetter =
      activeLetter === "All" ||
      item.word.toUpperCase().startsWith(activeLetter);

    return matchesSearch && matchesLetter;
  });

  wordCount.textContent = `${words.length} word${words.length === 1 ? "" : "s"}`;

  savedList.innerHTML = filtered.length ? filtered.map(item => `
    <li class="saved-item">
      <h3>${capitalise(item.word)}</h3>
      <p>${item.definition}</p>
      ${item.ownSentence ? `<p><strong>My sentence:</strong> ${item.ownSentence}</p>` : ""}
      ${item.notes ? `<p><strong>Notes:</strong> ${item.notes}</p>` : ""}
      <p><small>Saved: ${new Date(item.savedAt).toLocaleDateString()}</small></p>
      <div class="saved-actions">
        <button onclick="loadSavedWord('${escapeQuotes(item.word)}')">Open</button>
        <button onclick="deleteWord('${escapeQuotes(item.word)}')">Delete</button>
      </div>
    </li>
  `).join("") : `<li class="saved-item"><p>No saved words yet.</p></li>`;
}

function loadSavedWord(word) {
  const words = getSavedWords();
  const item = words.find(w => w.word.toLowerCase() === word.toLowerCase());
  if (!item) return;

  currentWord = item;
  currentAudio = "";
  showResult(item);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function deleteWord(word) {
  const words = getSavedWords().filter(w => w.word.toLowerCase() !== word.toLowerCase());
  setSavedWords(words);
  renderSavedWords();
}

function buildAzButtons() {
  const letters = ["All", ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
  azButtons.innerHTML = letters.map(letter => `
    <button class="${letter === activeLetter ? "active" : ""}" onclick="setActiveLetter('${letter}')">${letter}</button>
  `).join("");
}

function setActiveLetter(letter) {
  activeLetter = letter;
  buildAzButtons();
  renderSavedWords();
}

function capitalise(word) {
  return word ? word.charAt(0).toUpperCase() + word.slice(1) : "";
}

function escapeQuotes(text) {
  return String(text).replace(/'/g, "\\'");
}

audioBtn.addEventListener("click", () => {
  if (currentAudio) new Audio(currentAudio).play();
});

searchBtn.addEventListener("click", searchWord);
wordInput.addEventListener("keydown", e => {
  if (e.key === "Enter") searchWord();
});

saveBtn.addEventListener("click", saveCurrentWord);
filterInput.addEventListener("input", renderSavedWords);

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("service-worker.js");
}

buildAzButtons();
renderSavedWords();
