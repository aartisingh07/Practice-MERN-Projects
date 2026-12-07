import { useState } from 'react';
import { Button } from './Button';

function buildInitialState(fields, initialValues = {}) {
  return fields.reduce((acc, field) => {
    acc[field.name] = initialValues[field.name] ?? field.defaultValue ?? '';
    return acc;
  }, {});
}

/**
 * Reusable schema-driven Form component managing controlled input state,
 * field-level validation, reset behavior, and dynamic submission callbacks.
 */
export function Form({
  title,
  subtitle,
  fields = [],
  initialValues = {},
  submitLabel = 'Submit',
  resetLabel = 'Reset',
  onSubmit,
}) {
  const [values, setValues] = useState(() =>
    buildInitialState(fields, initialValues)
  );
  const [errors, setErrors] = useState({});
  const [statusMessage, setStatusMessage] = useState('');

  const handleChange = (name, value) => {
    setValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
    if (statusMessage) {
      setStatusMessage('');
    }
  };

  const validate = () => {
    const nextErrors = {};
    for (const field of fields) {
      const rawValue = String(values[field.name] ?? '').trim();
      if (field.required && !rawValue) {
        nextErrors[field.name] = `${field.label} is required.`;
      } else if (field.minLength && rawValue.length < field.minLength) {
        nextErrors[field.name] = `${field.label} must be at least ${field.minLength} characters.`;
      }
    }
    return nextErrors;
  };

  const handleReset = () => {
    setValues(buildInitialState(fields, initialValues));
    setErrors({});
    setStatusMessage('');
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const validationErrors = validate();

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setStatusMessage('');
      return;
    }

    onSubmit?.(values);
    setValues(buildInitialState(fields, initialValues));
    setErrors({});
    setStatusMessage('Saved and added to the list!');
  };

  return (
    <form className="ui-form" onSubmit={handleSubmit} noValidate>
      {(title || subtitle) && (
        <div className="ui-form__header">
          {title && <h2 className="ui-form__title">{title}</h2>}
          {subtitle && <p className="ui-form__subtitle">{subtitle}</p>}
        </div>
      )}

      <div className="ui-form__fields">
        {fields.map((field) => {
          const fieldId = `form-field-${field.name}`;
          const error = errors[field.name];
          const value = values[field.name] ?? '';

          return (
            <div key={field.name} className="ui-form__group">
              <label htmlFor={fieldId} className="ui-form__label">
                {field.label}
                {field.required && <span className="ui-form__req"> *</span>}
              </label>

              {field.type === 'textarea' ? (
                <textarea
                  id={fieldId}
                  name={field.name}
                  rows={field.rows ?? 3}
                  value={value}
                  placeholder={field.placeholder}
                  className={`ui-input ${error ? 'is-invalid' : ''}`}
                  onChange={(e) => handleChange(field.name, e.target.value)}
                />
              ) : field.type === 'select' ? (
                <select
                  id={fieldId}
                  name={field.name}
                  value={value}
                  className={`ui-input ${error ? 'is-invalid' : ''}`}
                  onChange={(e) => handleChange(field.name, e.target.value)}
                >
                  {(field.options ?? []).map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id={fieldId}
                  type={field.type ?? 'text'}
                  name={field.name}
                  value={value}
                  placeholder={field.placeholder}
                  className={`ui-input ${error ? 'is-invalid' : ''}`}
                  onChange={(e) => handleChange(field.name, e.target.value)}
                />
              )}

              {error && (
                <p className="ui-form__error" role="alert">
                  {error}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {statusMessage && (
        <p className="ui-form__success" role="status">
          {statusMessage}
        </p>
      )}

      <div className="ui-form__actions">
        <Button type="submit" variant="primary">
          {submitLabel}
        </Button>
        <Button type="button" variant="outline" onClick={handleReset}>
          {resetLabel}
        </Button>
      </div>
    </form>
  );
}
