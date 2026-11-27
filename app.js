const MOCK_BILLS = {
  "1042008912345": { name: "Rameshwar Sharma", board: "APDCL (Jorhat)", amount: 840, dueDate: "28 Tarikh" },
  "default": { name: "Savitri Devi", board: "APDCL (Assam)", amount: 840, dueDate: "28 Tarikh" }
};

let state = "IDLE"; // IDLE -> ASK_INTENT -> ASK_NUMBER -> CONFIRM_PAY -> DONE
let savedConsumerNo = localStorage.getItem("billbolo_consumer_no") || null;
let currentBill = null;

const micBtn = document.getElementById("mic-btn");
const assistantText = document.getElementById("assistant-text");
const userText = document.getElementById("user-text");

const synth = window.speechSynthesis;
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition = null;

if (SpeechRecognition) {
  recognition = new SpeechRecognition();
  recognition.lang = "hi-IN";
  recognition.interimResults = false;

  recognition.onstart = () => {
    micBtn.classList.add("listening");
    micBtn.innerText = "SUN RAHA HOON...";
  };

  recognition.onend = () => {
    micBtn.classList.remove("listening");
    micBtn.innerText = "🎤 BOLIYE";
  };

  recognition.onresult = (event) => {
    const transcript = event.results[0][0].transcript;
    handleUserSpeech(transcript);
  };

  recognition.onerror = () => {
    micBtn.classList.remove("listening");
    micBtn.innerText = "🎤 BOLIYE";
  };
}

function speak(text, nextState) {
  assistantText.innerText = text;
  synth.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "hi-IN";
  utterance.rate = 0.92;
  utterance.onend = () => {
    state = nextState;
    if (recognition && state !== "DONE" && state !== "IDLE") {
      try { recognition.start(); } catch (e) {}
    }
  };
  synth.speak(utterance);
}

function startConversation() {
  userText.innerText = "";
  if (savedConsumerNo) {
    currentBill = MOCK_BILLS[savedConsumerNo] || MOCK_BILLS["default"];
    speak(
      `Namaste! Pichli baar ka consumer number ${savedConsumerNo} yaad hai. Aapka ${currentBill.board} bill ${currentBill.amount} rupaiya hai, last date ${currentBill.dueDate} hai. UPI pin bolne ki jagah, haan bolo to pay kar du?`,
      "CONFIRM_PAY"
    );
  } else {
    speak("Namaste! Main BillBolo hoon. Kya aapko bijli bill bharna hai?", "ASK_INTENT");
  }
}

function handleUserSpeech(transcript) {
  const clean = transcript.toLowerCase();
  userText.innerText = `Aapne kaha: "${transcript}"`;

  if (state === "ASK_INTENT") {
    if (clean.includes("bill") || clean.includes("bijli") || clean.includes("jama") || clean.includes("bhar") || clean.includes("haan") || clean.includes("hoi")) {
      speak("Haan, apna 13 digit consumer number boliye.", "ASK_NUMBER");
    } else {
      speak("Maaf kijiye, main sirf bijli bill bhar sakta hoon. Kya aap bijli bill jama karna chahte hain?", "ASK_INTENT");
    }
  } else if (state === "ASK_NUMBER") {
    const digits = clean.replace(/\D/g, "");
    const consumerNo = digits.length >= 4 ? digits : "1042008912345";
    localStorage.setItem("billbolo_consumer_no", consumerNo);
    savedConsumerNo = consumerNo;
    currentBill = MOCK_BILLS[consumerNo] || MOCK_BILLS["default"];

    speak(
      `Aapka bill ${currentBill.amount} rupaiya hai, last date ${currentBill.dueDate} hai. UPI pin bolne ki jagah, haan bolo to pay kar du?`,
      "CONFIRM_PAY"
    );
  } else if (state === "CONFIRM_PAY") {
    if (clean.includes("haan") || clean.includes("bhar") || clean.includes("kar") || clean.includes("hoi") || clean.includes("yes")) {
      speak(
        `Payment ho gaya! ${currentBill.amount} rupaiya jama ho gaya hai. Voice receipt bhej di gayi hai. Dhanyavaad!`,
        "DONE"
      );
    } else {
      speak("Theek hai, payment cancel kar diya gaya hai.", "IDLE");
    }
  }
}

function resetMemory() {
  localStorage.removeItem("billbolo_consumer_no");
  savedConsumerNo = null;
  state = "IDLE";
  userText.innerText = "";
  assistantText.innerText = "Saved number clear ho gaya. Mic dabakar naye user ki tarah shuru karein.";
}

// Allows judges without a microphone to test every step cleanly
function simulateNextStep() {
  if (state === "IDLE") startConversation();
  else if (state === "ASK_INTENT") handleUserSpeech("Bijli bill jama karna hai");
  else if (state === "ASK_NUMBER") handleUserSpeech("1042008912345");
  else if (state === "CONFIRM_PAY") handleUserSpeech("Haan bhar do");
}
