/* Galorent Operation First 50, provider-confirmed Formspree delivery.
   No user information is sent in analytics events. */
(() => {
  const form = document.querySelector('form[data-form="first-50"][data-deliver="formspree"]');
  if (!form) return;
  const state = form.querySelector('[data-form-state]');
  const button = form.querySelector('button[type="submit"]');
  let pending = false;

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (pending || !form.reportValidity()) return;
    pending = true;
    if (button) button.disabled = true;
    if (state) state.textContent = 'Submitting application...';

    try {
      const response = await fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' }
      });
      if (!response.ok) {
        let errorText = 'Submission was not accepted. Please try again.';
        try {
          const data = await response.json();
          if (Array.isArray(data.errors) && data.errors.length) {
            errorText = data.errors.map((e) => e.message).filter(Boolean).join(' ');
          }
        } catch (_) { /* Keep generic error */ }
        throw new Error(errorText);
      }
      form.reset();
      if (state) state.textContent = 'Application received. Thank you for your interest in Operation First 50. If selected, we will contact you with next steps.';
      document.dispatchEvent(new CustomEvent('galorent:form-confirmed', { detail: Object.freeze({ form: 'first-50' }) }));
    } catch (error) {
      if (state) state.textContent = error && error.message ? error.message : 'Unable to submit. Please try again.';
    } finally {
      pending = false;
      if (button) button.disabled = false;
    }
  });
})();
