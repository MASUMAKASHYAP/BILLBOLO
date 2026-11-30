let state = "IDLE"; // IDLE -> ASK_NUMBER -> CONFIRM_PAY -> DONE
let savedConsumerNo = localStorage.getItem("billbolo_consumer_no") || null;
let currentBill = null;
let userLang = "hi"; // "hi" or "as" (Assamese)

const micBtn = document.getElementById("mic-btn");
const statusBadge = document.getElementById("status-badge");
const chatBox = document.getElementById("chat-box");
const textInput = document.getElementById("text-input");

const synth = window.speechSynthesis;
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition = null;

if (SpeechRecognition) {
  recognition = new SpeechRecognition();
  recognition.lang = "hi-IN";
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  recognition.onstart = () => {
    micBtn.classList.add("listening");
    micBtn.innerText = "SUN RAHA HOON...";
    statusBadge.innerText = "Listening... Ab bolein";
  };

  recognition.onend = () => {
    micBtn.classList.remove("listening");
    micBtn.innerText = "🎤 BOLIYE";
    if (statusBadge.innerText.startsWith("Listening")) {
      statusBadge.innerText = "Ready — Dobara bolne ke liye Mic dabayein";
    }
  };

  recognition.onerror = (event) => {
    micBtn.classList.remove("listening");
    micBtn.innerText = "🎤 BOLIYE";
    statusBadge.innerText = `Mic error (${event.error}) — Neeche type bhi kar sakte hain`;
  };

  recognition.onresult = (event) => {
    const transcript = event.results[0][0].transcript;
    processUserInput(transcript);
  };
} else {
  statusBadge.innerText = "Browser voice support nahi hai — Neeche type karein";
}

function addMessage(text, sender) {
  const div = document.createElement("div");
  div.className = `msg ${sender}`;
  div.innerText = text;
  chatBox.appendChild(div);
  chatBox.scrollTop = chatBox.scrollHeight;
}

function speak(text, nextState, autoListen = false) {
  addMessage(text, "bot");
  state = nextState;

  if (!synth) return;
  synth.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "hi-IN";
  utterance.rate = 0.95;

  utterance.onend = () => {
    if (autoListen && recognition && state !== "DONE" && state !== "IDLE") {
      try {
        recognition.start();
      } catch (e) {}
    }
  };
  synth.speak(utterance);
}

function startListening() {
  if (!recognition) {
    alert("Please use Google Chrome or Microsoft Edge for voice input, or type in the box below.");
    return;
  }
  try {
    recognition.start();
  } catch (e) {
    recognition.stop();
  }
}

function sendTextInput() {
  const val = textInput.value.trim();
  if (!val) return;
  textInput.value = "";
  processUserInput(val);
}

// Dynamically generates a deterministic APDCL bill for ANY consumer number the user speaks
function fetchDynamicBill(consumerNo) {
  const knownBills = {
    "1042008912345": { consumerNo: "1042008912345", board: "APDCL Jorhat", amount: 840, dueDate: "28 Tarikh" }
  };
  if (knownBills[consumerNo]) return knownBills[consumerNo];

  let hash = 0;
  for (let i = 0; i < consumerNo.length; i++) {
    hash = (hash * 31 + consumerNo.charCodeAt(i)) % 1500;
  }
  const amount = 450 + hash; // Generates realistic amount between ₹450 and ₹1950
  return {
    consumerNo,
    board: "APDCL Assam",
    amount,
    dueDate: "28 Tarikh"
  };
}

// Converts spoken Hindi/Assamese number words to digits if user speaks words instead of digits
function extractConsumerNumber(text) {
  const wordMap = {
    "zero": "0", "shunya": "0", "ek": "1", "one": "1", "do": "2", "two": "2", "dui": "2",
    "teen": "3", "three": "3", "tini": "3", "char": "4", "four": "4", "sari": "4",
    "paanch": "5", "five": "5", "pas": "5", "chhe": "6", "six": "6", "soy": "6",
    "saat": "7", "seven": "7", "hat": "7", "aath": "8", "eight": "8", "aath": "8",
    "nau": "9", "nine": "9", "no": "9"
  };

  let normalized = text.toLowerCase();
  for (const [word, digit] of Object.entries(wordMap)) {
    normalized = normalized.replace(new RegExp(`\\b${word}\\b`, "g"), digit);
  }
  const digits = normalized.replace(/\D/g, "");
  return digits.length >= 4 ? digits : null;
}

function processUserInput(rawText) {
  addMessage(rawText, "user");
  const text = rawText.toLowerCase();

  // Detect Assamese cues
  if (text.includes("hoi") || text.includes("koto") || text.includes("bijuli") || text.includes("diya") || text.includes("koribo")) {
    userLang = "as";
  }

  const extractedNumber = extractConsumerNumber(text);

  // 1. User wants to change saved number
  if (text.includes("change") || text.includes("badal") || text.includes("naya") || text.includes("dusra")) {
    savedConsumerNo = null;
    localStorage.removeItem("billbolo_consumer_no");
    speak(
      userLang === "as"
        ? "Thik ase, notun consumer number kouk."
        : "Theek hai, apna naya consumer number boliye.",
      "ASK_NUMBER",
      true
    );
    return;
  }

  // 2. User cancels at any point
  if (text.includes("nahi") || text.includes("cancel") || text.includes("ruko") || text.includes("band") || text.includes("nahai")) {
    speak(
      userLang === "as"
        ? "Thik ase, payment cancel kora hol. Dorkar hole akou kobo."
        : "Theek hai, payment cancel kar diya gaya hai. Jab chahein tab bolein.",
      "IDLE",
      false
    );
    return;
  }

  // 3. If user directly spoke a consumer number at ANY step
  if (extractedNumber) {
    savedConsumerNo = extractedNumber;
    localStorage.setItem("billbolo_consumer_no", extractedNumber);
    currentBill = fetchDynamicBill(extractedNumber);

    const reply = userLang === "as"
      ? `Consumer number ${extractedNumber} r APDCL bill ${currentBill.amount} toka hoise, last date ${currentBill.dueDate}. UPI pin nidiyakoi pay koribo ne? Hoi kouk.`
      : `Consumer number ${extractedNumber} ka bill ${currentBill.amount} rupaiya hai, last date ${currentBill.dueDate} hai. UPI pin bolne ki jagah, haan bolo to pay kar du?`;

    speak(reply, "CONFIRM_PAY", true);
    return;
  }

  // 4. User confirms payment when bill is ready
  if (state === "CONFIRM_PAY" && (text.includes("haan") || text.includes("ha") || text.includes("bhar") || text.includes("pay") || text.includes("kar") || text.includes("hoi") || text.includes("diya") || text.includes("yes") || text.includes("ok"))) {
    const txnId = "UPI" + Math.floor(100000 + Math.random() * 900000);
    const reply = userLang === "as"
      ? `Payment hoi gol! ${currentBill.amount} toka jama hol. Receipt ID ${txnId} apunar WhatsApp ot pathai diya hoise.`
      : `Payment ho gaya! ${currentBill.amount} rupaiya jama ho gaya hai. Receipt ID ${txnId} aapke phone par bhej di gayi hai.`;

    statusBadge.innerText = `Paid ₹${currentBill.amount} • Ref: ${txnId}`;
    speak(reply, "DONE", false);
    return;
  }

  // 5. User asks to pay electricity bill (or greets)
  if (text.includes("bill") || text.includes("bijli") || text.includes("bijuli") || text.includes("jama") || text.includes("bhar") || text.includes("pay") || text.includes("namaste") || text.includes("hello")) {
    if (savedConsumerNo) {
      currentBill = fetchDynamicBill(savedConsumerNo);
      const reply = userLang === "as"
        ? `Namaskar! Agor consumer number ${savedConsumerNo} monot ase. Apunar bill ${currentBill.amount} toka, last date ${currentBill.dueDate}. Pay koribo ne? Hoi kouk.`
        : `Namaste! Pichli baar ka consumer number ${savedConsumerNo} yaad hai. Aapka bill ${currentBill.amount} rupaiya hai, last date ${currentBill.dueDate} hai. Haan bolo to pay kar du?`;
      speak(reply, "CONFIRM_PAY", true);
    } else {
      const reply = userLang === "as"
        ? "Namaskar! Bijuli bill bhoribor babe apunar consumer number kouk."
        : "Namaste! Bijli bill jama karne ke liye apna consumer number boliye.";
      speak(reply, "ASK_NUMBER", true);
    }
    return;
  }

  // 6. Fallback guidance if user says something unexpected
  if (state === "ASK_NUMBER") {
    speak("Kripya apna consumer number bolein (jaise 1042008912345).", "ASK_NUMBER", true);
  } else if (state === "CONFIRM_PAY") {
    speak(`Aapka bill ${currentBill.amount} rupaiya hai. Bharne ke liye "Haan bhar do" bolein, ya cancel karne ke liye "Nahi" bolein.`, "CONFIRM_PAY", true);
  } else {
    speak("Main aapka bijli bill bharne mein madad kar sakta hoon. Shuru karne ke liye bolein: 'Bijli bill jama karna hai'.", "IDLE", true);
  }
}

function resetAll() {
  state = "IDLE";
  currentBill = null;
  chatBox.innerHTML = `<div class="msg bot">Conversation reset ho gaya. Mic dabakar bolein: <b>"Bijli bill jama karna hai"</b></div>`;
  statusBadge.innerText = "Ready — Mic dabayein aur bolein";
}

function forgetNumber() {
  localStorage.removeItem("billbolo_consumer_no");
  savedConsumerNo = null;
  resetAll();
  statusBadge.innerText = "Saved consumer number delete kar diya gaya";
}
