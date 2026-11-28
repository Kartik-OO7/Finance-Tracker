export const Alert = ({ kind = 'error', children }) => (children ? <div className={`alert ${kind}`} role="alert">{children}</div> : null);
export const Loading = ({ text = 'Loading…' }) => <p className="muted pad">{text}</p>;
export const Empty = ({ children }) => <p className="empty">{children}</p>;
