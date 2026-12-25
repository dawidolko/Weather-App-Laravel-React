/* The form shared by the sign-in, registration and account pages: it keeps the fields, sends them and shows the errors. */
import { useId, useState } from "react";
import PropTypes from "prop-types";
import useTitle from "../lib/title";
import useNotice from "./useNotice";

export default function AuthForm({ title, fields, button, start = {}, onSend, done, children }) {
  const [values, setValues] = useState(start);
  const [errors, setErrors] = useState({});
  const [problem, setProblem] = useState("");
  const [sending, setSending] = useState(false);
  const [notice, show] = useNotice();
  const id = useId();
  useTitle(title);

  const send = async (event) => {
    event.preventDefault();
    setErrors({});
    setProblem("");
    setSending(true);
    try {
      await onSend(values);
      if (done) show(done);
    } catch (error) {
      setErrors(error.fields ?? {});
      setProblem(error.message);
    }
    setSending(false);
  };

  return (
    <div className="page page--narrow wrap">
      <h1>{title}</h1>
      <form onSubmit={send} className="form">
        {problem && (
          <p className="problem" role="alert">
            {problem}
          </p>
        )}
        {fields.map(({ name, label, hint, ...input }) => (
          <div key={name}>
            <label htmlFor={`${id}-${name}`}>{label}</label>
            <input
              {...input}
              id={`${id}-${name}`}
              name={name}
              aria-invalid={Boolean(errors[name])}
              aria-describedby={errors[name] || hint ? `${id}-${name}-note` : undefined}
              value={values[name] ?? ""}
              onChange={(event) => setValues({ ...values, [name]: event.target.value })}
            />
            {(errors[name] || hint) && (
              <p id={`${id}-${name}-note`} className={errors[name] ? "form__error" : "hint"}>
                {errors[name]?.[0] ?? hint}
              </p>
            )}
          </div>
        ))}
        <button className="button button--main" disabled={sending}>
          {sending ? "Sending" : button}
        </button>
      </form>
      {children}
      {notice}
    </div>
  );
}

AuthForm.propTypes = {
  title: PropTypes.string.isRequired,
  fields: PropTypes.array.isRequired,
  button: PropTypes.string.isRequired,
  start: PropTypes.object,
  onSend: PropTypes.func.isRequired,
  done: PropTypes.string,
  children: PropTypes.node,
};
