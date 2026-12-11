/* login.js – Anmelden / Registrieren, danach zurück zur Zielseite */

const form = document.getElementById("login-form");
const errorEl = document.getElementById("auth-error");
const noteEl = document.getElementById("auth-note");

/** Nur relative Ziele zulassen – kein offener Redirect über ?next= */
function nextTarget() {
  // Native App kennt nur Scanner und Info (js/app-modus.js), index.html gibt es dort nicht.
  const standard = APP_GRATIS ? "scanner.html" : "index.html";
  const raw = new URLSearchParams(location.search).get("next") || standard;
  return /^[\w.-]+\.html(\?[\w=&%.-]*)?$/.test(raw) ? raw : standard;
}

// Wer schon angemeldet ist, muss sich nicht noch einmal anmelden.
sb.auth.getSession().then(({ data }) => {
  if (data.session) location.replace(nextTarget());
});

onAuth((user) => {
  if (user) location.replace(nextTarget());
});

function setBusy(busy, label) {
  form.querySelectorAll("button").forEach((b) => (b.disabled = busy));
  noteEl.innerHTML = busy ? `<span class="spinner"></span>${label}` : "";
}

function credentials() {
  return {
    email: document.getElementById("email").value.trim(),
    password: document.getElementById("password").value,
  };
}

/** Gleiche Regel wie in Supabase: mind. 10 Zeichen mit Klein-, Großbuchstaben, Ziffer und Sonderzeichen. */
function passwordOk(pw) {
  return pw.length >= 10 && /[a-z]/.test(pw) && /[A-Z]/.test(pw) && /\d/.test(pw) && /[^A-Za-z0-9]/.test(pw);
}

function validate({ email, password }, mode) {
  if (!email) return "Bitte gib deine E-Mail-Adresse ein.";
  // Anmelden: nur auf leer pruefen, bestehende Konten duerfen aeltere, kuerzere Passwoerter haben.
  if (mode !== "sign-up") return password ? null : "Bitte gib dein Passwort ein.";
  if (!passwordOk(password)) return t("login_pw_rule");
  return null;
}

async function submit(mode) {
  errorEl.textContent = "";
  noteEl.textContent = "";

  const creds = credentials();
  const problem = validate(creds, mode);
  if (problem) {
    errorEl.textContent = problem;
    document.getElementById(creds.email ? "password" : "email").focus();
    return;
  }

  if (mode === "sign-up" && !document.getElementById("rules-accept").checked) {
    errorEl.textContent = t("login_rules_required");
    return;
  }

  setBusy(true, mode === "sign-up" ? "Konto wird angelegt …" : "Anmeldung läuft …");
  try {
    if (mode === "sign-up") {
      await signUp(creds.email, creds.password);
      setBusy(false);
      noteEl.textContent =
        "Konto angelegt. Falls eine Bestätigung nötig ist: E-Mail-Postfach prüfen und danach anmelden.";
    } else {
      await signIn(creds.email, creds.password);
      // Weiterleitung übernimmt onAuth – Buttons bleiben so lange gesperrt.
    }
  } catch (e) {
    setBusy(false);
    errorEl.textContent = e.message;
  }
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  submit("sign-in");
});

form.querySelector('[data-action="sign-up"]').addEventListener("click", () => submit("sign-up"));

document.getElementById("forgot-password").addEventListener("click", async () => {
  errorEl.textContent = "";
  noteEl.textContent = "";

  const email = document.getElementById("email").value.trim();
  if (!email) {
    errorEl.textContent = "Bitte zuerst deine E-Mail-Adresse eingeben.";
    document.getElementById("email").focus();
    return;
  }

  setBusy(true, "E-Mail wird verschickt …");
  try {
    await requestPasswordReset(email);
    setBusy(false);
    noteEl.textContent =
      "Falls ein Konto mit dieser E-Mail existiert, ist eine Mail mit einem Link zum Zurücksetzen unterwegs.";
  } catch (e) {
    setBusy(false);
    errorEl.textContent = e.message;
  }
});
