/* GALORENT form adapter. Provider neutral and inactive by default.
   A form sends nothing until its data-endpoint attribute is set at founder approved activation
   (docs/website-revision/FORMS_ACTIVATION.md). Provider: Web3Forms. While inactive the submit button is disabled and no
   value is read, stored or transmitted. On localhost only, ?preview=active simulates a successful
   submission so the flow can be reviewed without any network request. */
(() => {
  const params = new URLSearchParams(location.search);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
  const preview = local && params.get("preview") === "active";
  const editionKeys = { service: "SPD Service", free: "SPD Free", pro: "SPD Pro", corporate: "SPD Corporate", laboratory: "SPD Laboratory / Engineering" };
  const preset = editionKeys[params.get("edition")];

  document.querySelectorAll("[data-edition-select]").forEach((select) => {
    if (preset) select.value = preset;
  });

  document.querySelectorAll("form[data-form]").forEach((form) => {
    const endpoint = (form.getAttribute("data-endpoint") || "").trim();
    const button = form.querySelector('button[type="submit"]');
    const state = form.querySelector("[data-form-state]");
    const note = form.querySelector("[data-form-inactive]");
    const active = /^https:\/\//.test(endpoint);

    if (!active && !preview) {
      if (button) { button.disabled = true; button.setAttribute("aria-disabled", "true"); }
      form.addEventListener("submit", (event) => event.preventDefault());
      return;
    }

    if (note) note.hidden = true;
    if (active) { form.action = endpoint; form.method = "post"; }

    form.addEventListener("submit", (event) => {
      const invalid = [...form.querySelectorAll("input,select,textarea")].find((el) => !el.checkValidity());
      if (invalid) {
        event.preventDefault();
        invalid.focus();
        if (state) state.textContent = invalid.type === "checkbox" ? "Please tick the consent box to continue." : "Please check the highlighted field.";
        return;
      }
      if (preview && !active) {
        event.preventDefault();
        form.querySelectorAll("input,select,textarea,button").forEach((el) => { el.disabled = true; });
        if (state) state.textContent = form.dataset.form === "launch-list"
          ? "Preview only: you are on the Launch List. We will email you when SPD is ready."
          : "Preview only: thank you. Your answers would now be with the GALORENT team.";
        if (window.GalorentMeasurement && form.dataset.form === "first-50") window.GalorentMeasurement.record("tester_enrollment_start");
        return;
      }
      // Active: send with fetch so the visitor stays on galorent.com, and confirm only on the provider's success reply.
      event.preventDefault();
      if (button) button.disabled = true;
      if (state) state.textContent = "Sending…";
      fetch(endpoint, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } })
        .then((response) => response.json().catch(() => ({})).then((body) => ({ ok: response.ok && body.success !== false })))
        .then(({ ok }) => {
          if (!ok) throw new Error("rejected");
          form.querySelectorAll("input,select,textarea,button").forEach((el) => { el.disabled = true; });
          if (state) state.textContent = form.dataset.form === "launch-list"
            ? "You are on the Launch List. We will email you when SPD is ready."
            : form.dataset.form === "first-50" ? "Application received. Thank you. We will be in touch by email." : "Thank you. Your answers are with the GALORENT team.";
        })
        .catch(() => {
          if (button) button.disabled = false;
          if (state) state.textContent = "That did not send. Please try again, or email admin@galorent.com.";
        });
    });
  });
})();
