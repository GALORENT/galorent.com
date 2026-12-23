/* GALORENT forms. No outside form service (founder decision 2026-12-09).
   Each form prepares an email in the visitor's own email app, addressed to the GALORENT mailbox in data-to.
   The website itself sends and stores nothing: the message leaves only when the visitor presses send.
   A copy box is shown as a fallback for visitors without an email app. */
(() => {
  const params = new URLSearchParams(location.search);
  const editionKeys = { service: "SPD Service", free: "SPD Free", pro: "SPD Pro", corporate: "SPD Corporate", laboratory: "SPD Laboratory / Engineering" };
  const preset = editionKeys[params.get("edition")];
  document.querySelectorAll("[data-edition-select]").forEach((select) => { if (preset) select.value = preset; });

  const labelFor = (form, el) => {
    if (el.type === "radio" || el.type === "checkbox") {
      const legend = el.closest("fieldset")?.querySelector("legend");
      if (legend) return legend.textContent.trim();
    }
    const label = form.querySelector(`label[for="${el.id}"]`);
    return (label ? label.childNodes[0].textContent : el.name).trim();
  };

  const pair = (label, value) => `${label}${/[?:]$/.test(label) ? "" : ":"} ${value}`;
  const compose = (form) => {
    const lines = [];
    const groups = new Map();
    form.querySelectorAll("input,select,textarea").forEach((el) => {
      if (el.hasAttribute("data-form-copy") || !el.name) return;
      if (el.closest(".consent")) { lines.push(`${el.closest(".consent").textContent.trim()} ${el.checked ? "Yes" : "No"}`); return; }
      if ((el.type === "radio" || el.type === "checkbox")) {
        if (!el.checked) return;
        const key = labelFor(form, el);
        groups.set(key, [...(groups.get(key) || []), el.value]);
        return;
      }
      const value = el.value.trim();
      if (value) lines.push(pair(labelFor(form, el), value));
    });
    for (const [key, values] of groups) lines.push(pair(key, values.join(", ")));
    return lines.join("\n");
  };

  document.querySelectorAll("form[data-deliver=email]").forEach((form) => {
    const to = form.dataset.to;
    const subject = form.dataset.subject;
    const state = form.querySelector("[data-form-state]");
    const fallback = form.querySelector("[data-form-fallback]");
    const copy = form.querySelector("[data-form-copy]");
    const copyButton = form.querySelector("[data-form-copy-button]");

    if (copyButton) copyButton.addEventListener("click", () => {
      copy.select();
      const done = () => { copyButton.textContent = "Copied"; };
      if (navigator.clipboard) navigator.clipboard.writeText(copy.value).then(done, () => document.execCommand("copy") && done());
      else if (document.execCommand("copy")) done();
    });

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const invalid = [...form.querySelectorAll("input,select,textarea")].find((el) => !el.checkValidity());
      if (invalid) {
        invalid.focus();
        if (state) state.textContent = invalid.type === "checkbox" ? "Please tick the consent box to continue." : "Please check the highlighted field.";
        return;
      }
      const body = `${compose(form)}\n\nSent from galorent.com`;
      if (copy) copy.value = `To: ${to}\nSubject: ${subject}\n\n${body}`;
      if (fallback) fallback.hidden = false;
      if (state) state.textContent = "Your email app should now be open with the message ready. Press send there to finish.";
      if (window.GalorentMeasurement && form.dataset.form === "first-50") window.GalorentMeasurement.record("tester_enrollment_start");
      window.location.href = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    });
  });
})();
