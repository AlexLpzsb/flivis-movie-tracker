import { Link } from "react-router-dom";
import "./NotFound.css";

export const NotFound = () => {
  return (
    <main className="container not-found-page">
      <span className="not-found-code">404</span>
      <h1>Página no encontrada</h1>
      <p className="not-found-text">
        La ruta que buscas no existe o se ha movido.
      </p>
      <Link to="/" className="btn btn-primary">
        Volver al inicio
      </Link>
    </main>
  );
};