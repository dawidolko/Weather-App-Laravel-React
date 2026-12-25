/* The card shared by the login, registration and settings pages: it keeps the fields, sends them and shows the errors. */
import { useState } from "react";
import PropTypes from "prop-types";
import AnimatedPage from "./AnimatedPage/AnimatedPage";
import Hero from "./Hero/Hero";
import useNotice from "../hooks/useNotice";
import "../pages/Auth/Auth.scss";

export default function AuthForm({ page, title, fields, button, start = {}, onSend, done, children }) {
  const [values, setValues] = useState(start);
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [notice, showNotice] = useNotice();

  const send = async (event) => {
    event.preventDefault();
    setErrors({});
    setSending(true);
    try {
      await onSend(values);
      showNotice(done);
    } catch (error) {
      setErrors(error.fields);
      showNotice(error.message, "error");
    }
    setSending(false);
  };

  return (
    <AnimatedPage>
      <Hero title={page} cName="hero__img" />
      <div className="auth-container">
        <div className="auth-card">
          <h1 className="auth-title">{title}</h1>
          <form onSubmit={send} className="auth-form">
            {fields.map(({ name, label, ...input }) => (
              <div key={name}>
                <input
                  {...input}
                  aria-label={label}
                  aria-invalid={Boolean(errors[name])}
                  placeholder={label}
                  value={values[name] ?? ""}
                  onChange={(e) => setValues({ ...values, [name]: e.target.value })}
                  className="auth-input"
                />
                {errors[name] && <p className="auth-error">{errors[name][0]}</p>}
              </div>
            ))}
            <button className="auth-btn" disabled={sending}>
              {button}
            </button>
          </form>
          {children}
        </div>
      </div>
      {notice}
    </AnimatedPage>
  );
}

AuthForm.propTypes = {
  page: PropTypes.string.isRequired,
  title: PropTypes.string.isRequired,
  fields: PropTypes.array.isRequired,
  button: PropTypes.string.isRequired,
  start: PropTypes.object,
  onSend: PropTypes.func.isRequired,
  done: PropTypes.string.isRequired,
  children: PropTypes.node,
};
