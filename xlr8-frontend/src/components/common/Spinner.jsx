import "./Spinner.css";

export default function Spinner({ size = 20 }) {
  return (
    <span
      className="xlr8-spinner"
      style={{ width: size, height: size }}
      aria-label="Loading"
    />
  );
}
