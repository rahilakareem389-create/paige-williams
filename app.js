(() => {
  "use strict";

  // ------------------------------------------------------------------------
  // 1. EXISTING HERO #actor TYPEWRITER, WALKING & VOICE CONTROLLER
  // ------------------------------------------------------------------------
  const actor = document.getElementById("actor");
  const sayText = document.getElementById("sayText");
  const sayDots = document.getElementById("sayDots");
  const listenBtn = document.getElementById("listenBtn");

  const messages = [
    "Hi! I'm Dr. Paige Williams — welcome to my world.",
    "I'm a researcher, author and educator on leadership in moments that matter.",
    "With a PhD in Organisational Behaviour, I help leaders see complexity clearly.",
    "Explore my keynotes below to see how practical frameworks shift decisions.",
    "Quick wellbeing cue: pause for water and one slow breath before your next call.",
    "Consistent restorative sleep sharpens executive judgment under pressure.",
    "Scroll down for Keynotes and About — or enquire to connect with my team.",
  ];

  let msgIndex = 0;
  let typeTimer = null;
  let cycleTimer = null;
  let speakingEnabled = false;

  if (actor && sayText && sayDots) {
    messages.forEach((_, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.setAttribute("aria-label", `Message ${idx + 1}`);
      btn.addEventListener("click", () => showActorMessage(idx));
      sayDots.appendChild(btn);
    });

    function showActorMessage(idx) {
      msgIndex = idx;
      const text = messages[idx];
      if (typeTimer) clearInterval(typeTimer);
      if (cycleTimer) clearTimeout(cycleTimer);

      const dotButtons = sayDots.querySelectorAll("button");
      dotButtons.forEach((b, i) => b.classList.toggle("on", i === idx));

      actor.classList.remove("walking");
      actor.classList.add("talking");
      sayText.textContent = "";

      let charIdx = 0;
      typeTimer = setInterval(() => {
        charIdx += 1;
        sayText.textContent = text.slice(0, charIdx);
        if (charIdx >= text.length) {
          clearInterval(typeTimer);
          actor.classList.remove("talking");
          actor.classList.add("present");
          cycleTimer = setTimeout(() => {
            actor.classList.remove("present");
            showActorMessage((msgIndex + 1) % messages.length);
          }, 4200);
        }
      }, 26);

      if (speakingEnabled && typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
      }
    }

    if (listenBtn) {
      listenBtn.addEventListener("click", () => {
        speakingEnabled = !speakingEnabled;
        listenBtn.setAttribute("aria-pressed", String(speakingEnabled));
        if (!speakingEnabled && typeof window !== "undefined" && "speechSynthesis" in window) {
          window.speechSynthesis.cancel();
        } else {
          showActorMessage(msgIndex);
        }
      });
    }

    showActorMessage(0);
  }

  // ------------------------------------------------------------------------
  // 2. KEYNOTES ANIMATED TEXT & ROTATING HIGHLIGHTS (#keynotes)
  // ------------------------------------------------------------------------
  const knStage = document.getElementById("knStage");
  const knHeading = document.getElementById("keynotes-heading");
  const knPill = document.getElementById("knPill");
  const knSub = document.getElementById("knSub");
  const knCards = document.querySelectorAll(".pw-kn-card");

  const knSlides = [
    {
      verb: "Strengthen",
      pill: "what leaders see",
      sub: "with <strong>Dr. Paige Williams’</strong> research-backed keynotes",
    },
    {
      verb: "Elevate",
      pill: "moments that matter",
      sub: "through <strong>systems thinking</strong> &amp; adaptive leadership",
    },
    {
      verb: "Transform",
      pill: "high-stakes clarity",
      sub: "grounded in <strong>Organisational Behaviour</strong> &amp; Wellbeing Science",
    },
  ];

  let activeKn = 0;
  let knInterval = null;

  function replayTextAnim(el) {
    if (!el) return;
    el.classList.remove("pw-text-anim");
    void el.offsetWidth;
    el.classList.add("pw-text-anim");
  }

  function setKeynote(index) {
    const slide = knSlides[index];
    if (!slide) return;
    activeKn = index;

    if (knHeading) {
      knHeading.textContent = slide.verb;
      replayTextAnim(knHeading);
    }
    if (knPill) {
      knPill.textContent = slide.pill;
      replayTextAnim(knPill);
    }
    if (knSub) {
      knSub.innerHTML = slide.sub;
      replayTextAnim(knSub);
    }

    knCards.forEach((card, i) => {
      const active = i === index;
      card.classList.toggle("is-active", active);
      card.setAttribute("aria-selected", String(active));
    });
  }

  function startKeynoteLoop() {
    if (knInterval) clearInterval(knInterval);
    if (knCards.length > 0) {
      knInterval = setInterval(() => {
        setKeynote((activeKn + 1) % knSlides.length);
      }, 5000);
    }
  }

  knCards.forEach((card) => {
    card.addEventListener("click", () => {
      const idx = parseInt(card.getAttribute("data-kn"), 10);
      if (!Number.isNaN(idx)) {
        setKeynote(idx);
        startKeynoteLoop();
      }
    });
  });

  if (knStage && typeof IntersectionObserver !== "undefined") {
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) knStage.classList.add("is-visible");
        });
      },
      { threshold: 0.2 }
    );
    obs.observe(knStage);
  } else if (knStage) {
    knStage.classList.add("is-visible");
  }

  startKeynoteLoop();

  // ------------------------------------------------------------------------
  // 3. ABOUT COLLAGE & PILLARS SYNC (#about)
  // ------------------------------------------------------------------------
  const pillars = document.querySelectorAll(".pw-pillar");
  const blobs = document.querySelectorAll(".pw-blob");

  function setAboutPillar(key) {
    pillars.forEach((p) => p.classList.toggle("is-active", p.getAttribute("data-pillar") === key));
    blobs.forEach((b) => b.classList.toggle("is-active", b.getAttribute("data-pillar") === key));
  }

  pillars.forEach((p) => p.addEventListener("click", () => setAboutPillar(p.getAttribute("data-pillar"))));
  blobs.forEach((b) => b.addEventListener("click", () => setAboutPillar(b.getAttribute("data-pillar"))));

  // ------------------------------------------------------------------------
  // 4. ENQUIRE FORM (#contact)
  // ------------------------------------------------------------------------
  const enquireForm = document.getElementById("enquireForm");
  const enqStatus = document.getElementById("enqStatus");

  if (enquireForm) {
    enquireForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("enqName").value.trim() || "there";
      const topic = document.getElementById("enqTopic").value;
      enqStatus.textContent = `Thank you, ${name}. Your ${topic} enquiry for Dr. Paige Williams has been received.`;
      enquireForm.reset();
    });
  }
})();
