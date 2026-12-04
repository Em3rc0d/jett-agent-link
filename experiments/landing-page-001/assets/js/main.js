/* main.js — mobile nav, request builder, footer year. Vanilla ES6+, no network calls. */
(() => {
  'use strict';

  const root = document.documentElement;
  root.classList.add('js');

  const SERVICES = {
    correccion: 'Corrección de pintura',
    ceramica: 'Protección cerámica',
    interior: 'Detallado interior',
    exterior: 'Detallado exterior y mantenimiento',
    evaluar: 'Aún no lo sé: necesito orientación'
  };
  const PLACEHOLDER = 'Completa el formulario para generar el resumen.';

  /* ---------- Mobile navigation ---------- */
  const initNav = () => {
    const toggle = document.querySelector('.nav__toggle');
    const panel = document.getElementById('nav-panel');
    if (!toggle || !panel) return;

    const desktop = window.matchMedia('(min-width: 1024px)');

    const setOpen = (open, returnFocus = false) => {
      toggle.setAttribute('aria-expanded', String(open));
      panel.classList.toggle('is-open', open);
      if (!open && returnFocus) toggle.focus();
    };

    toggle.addEventListener('click', () => {
      setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });

    panel.addEventListener('click', (event) => {
      if (event.target.closest('a')) setOpen(false);
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        setOpen(false, true);
      }
    });

    document.addEventListener('click', (event) => {
      if (toggle.getAttribute('aria-expanded') === 'true' && !event.target.closest('.site-header')) {
        setOpen(false);
      }
    });

    const onViewport = () => { if (desktop.matches) setOpen(false); };
    if (desktop.addEventListener) desktop.addEventListener('change', onViewport);
    else desktop.addListener(onViewport);
  };

  /* ---------- Request builder ---------- */
  const initBuilder = () => {
    const form = document.getElementById('request-form');
    const summary = document.getElementById('summary');
    const copyBtn = document.getElementById('btn-copy');
    const status = document.getElementById('copy-status');
    if (!form || !summary || !copyBtn || !status) return;

    const fields = {
      service: document.getElementById('f-service'),
      vehicle: document.getElementById('f-vehicle'),
      year: document.getElementById('f-year'),
      notes: document.getElementById('f-notes')
    };
    const errors = {
      service: document.getElementById('e-service'),
      vehicle: document.getElementById('e-vehicle'),
      year: document.getElementById('e-year')
    };

    const maxYear = new Date().getFullYear() + 1;
    const clean = (value) => value.replace(/\s+/g, ' ').trim();

    const setStatus = (message, state) => {
      status.textContent = message;
      status.dataset.state = state || 'info';
    };

    const setError = (name, message) => {
      const field = fields[name];
      errors[name].textContent = message;
      if (message) field.setAttribute('aria-invalid', 'true');
      else field.removeAttribute('aria-invalid');
    };

    /* Returns the list of invalid field names; optionally paints messages. */
    const validate = (paint) => {
      const invalid = [];
      const service = fields.service.value;
      const vehicle = clean(fields.vehicle.value);
      const year = clean(fields.year.value);

      if (!SERVICES[service]) {
        invalid.push('service');
        if (paint) setError('service', 'Selecciona un servicio.');
      } else setError('service', '');

      if (!vehicle) {
        invalid.push('vehicle');
        if (paint) setError('vehicle', 'Indica la marca y el modelo.');
      } else setError('vehicle', '');

      if (year && (!/^\d{4}$/.test(year) || Number(year) < 1900 || Number(year) > maxYear)) {
        invalid.push('year');
        if (paint) setError('year', 'Escribe un año de 4 dígitos entre 1900 y ' + maxYear + ', o deja el campo vacío.');
      } else setError('year', '');

      return invalid;
    };

    const buildText = () => {
      const lines = [
        'SOLICITUD DE EVALUACIÓN — AUREUM DETAIL (demo)',
        '',
        'Servicio: ' + SERVICES[fields.service.value],
        'Vehículo: ' + clean(fields.vehicle.value)
      ];
      const year = clean(fields.year.value);
      if (year) lines.push('Año: ' + year);
      const notes = fields.notes.value.trim();
      lines.push('Condición u objetivo: ' + (notes || 'No indicado'));
      lines.push('', 'Resumen generado en el navegador. Aún no se ha enviado a ningún canal.');
      return lines.join('\n');
    };

    /* Live preview: only fills the summary when required fields are valid. Errors are painted on explicit actions. */
    const refresh = () => {
      const ready = validate(false).length === 0;
      summary.value = ready ? buildText() : PLACEHOLDER;
      return ready;
    };

    const focusFirstInvalid = (invalid) => {
      const target = fields[invalid[0]];
      if (target) target.focus();
    };

    form.addEventListener('input', () => {
      refresh();
      if (status.textContent) setStatus('', 'info');
    });
    form.addEventListener('change', refresh);

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const invalid = validate(true);
      if (invalid.length) {
        summary.value = PLACEHOLDER;
        setStatus('Revisa los campos marcados para generar el resumen.', 'error');
        focusFirstInvalid(invalid);
        return;
      }
      summary.value = buildText();
      setStatus('Resumen generado. Revísalo y usa «Copiar solicitud».', 'info');
    });

    form.addEventListener('reset', () => {
      window.setTimeout(() => {
        ['service', 'vehicle', 'year'].forEach((name) => setError(name, ''));
        summary.value = PLACEHOLDER;
        setStatus('Formulario limpio.', 'info');
      }, 0);
    });

    copyBtn.addEventListener('click', async () => {
      const invalid = validate(true);
      if (invalid.length) {
        summary.value = PLACEHOLDER;
        setStatus('Completa los campos obligatorios antes de copiar.', 'error');
        focusFirstInvalid(invalid);
        return;
      }
      const text = buildText();
      summary.value = text;

      if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') {
        summary.focus();
        summary.select();
        setStatus('Tu navegador no permite copiar automáticamente aquí. El texto quedó seleccionado: cópialo con Ctrl+C.', 'error');
        return;
      }

      try {
        await navigator.clipboard.writeText(text);
        setStatus('Solicitud copiada. Puedes pegarla en el canal comercial cuando esté disponible.', 'ok');
      } catch (err) {
        summary.focus();
        summary.select();
        setStatus('No se pudo copiar automáticamente. El texto quedó seleccionado: cópialo con Ctrl+C.', 'error');
      }
    });

    /* Service CTAs preselect the service, then the normal anchor jump continues. */
    document.querySelectorAll('a[data-service]').forEach((link) => {
      link.addEventListener('click', () => {
        const value = link.getAttribute('data-service');
        if (SERVICES[value]) {
          fields.service.value = value;
          setError('service', '');
          refresh();
        }
      });
    });

    refresh();
  };

  /* ---------- Footer year ---------- */
  const initYear = () => {
    const el = document.getElementById('year');
    if (el) el.textContent = String(new Date().getFullYear());
  };

  const start = () => {
    initNav();
    initBuilder();
    initYear();
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();