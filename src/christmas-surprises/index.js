// Sorpresas escondidas en la página de Navidad. Cada hallazgo se anota en el
// cuaderno (botón flotante) con su pista, y el progreso se guarda en el navegador.
import { NOTES, createChimes, createKeepsake, createSurpriseBook } from "./core.js";
import { listenForSecretWords } from "./keyboard.js";
import { mountGround } from "./ground.js";
import { mountSky } from "./sky.js";
import { createBears } from "./bears3d.js";

const CATALOG = [
  { id: "ventana", title: "La ventana que escribe", hint: "Asómate a la ventana de la casa: a veces escribe.", story: "Los caracteres de la ventana se reacomodan para dejarte mensajes." },
  { id: "luna", title: "La luna golosa", hint: "La luna tiene cosquillas. Tócala más de una vez (en el celular, toca el icono de luna).", story: "Le hiciste cosquillas a la luna y alguien terminó mordiéndola." },
  { id: "fugaz", title: "Estrella fugaz", hint: "Quédate mirando el cielo. Si algo lo cruza, atrápalo.", story: "Atrapaste una estrella fugaz a tiempo para pedir un deseo." },
  { id: "aurora", title: "Aurora boreal", hint: "Toca tres veces seguidas el sello del 25. (O un código viejo: arriba, arriba, abajo, abajo, izquierda, derecha, izquierda, derecha, B, A).", story: "Encendiste una aurora boreal en el cielo de esta noche." },
  { id: "nombre", title: "Tu nombre en las estrellas", hint: "Escribe tu nombre en el teclado, o mantén presionado el título «Que la noche te encuentre».", story: "Las estrellas se juntaron para escribir tu nombre." },
  { id: "pinguino", title: "Una pingüinita patinadora", hint: "Alguien firma como Pinguinita… tócale la firma, o escríbelo.", story: "La osita se vistió de pingüinita, con gorro navideño y lazo, y cruzó patinando para saludarte." },
  { id: "tormenta", title: "Tormenta de copos", hint: "Al botón de la nieve le encanta que lo toquen muchas veces seguidas.", story: "Desataste una tormenta de copos y la nieve se acumuló un ratito." },
  { id: "luces", title: "Las luces que cantan", hint: "La guirnalda de luces suena. Mi, mi, mi… mi, mi, mi…", story: "Tocaste el inicio de Jingle Bells y las luces terminaron la canción." },
  { id: "muneco", title: "Un muñeco de nieve", hint: "Al final de la página quedó un montoncito de nieve sin usar.", story: "Armaste un muñeco de nieve bolita por bolita." },
  { id: "trineo", title: "Alguien pasó volando", hint: "Haz sonar la campana del final.", story: "Sonó la campana y el osito cruzó el cielo en su trineo, con su reno de nariz brillante." },
  { id: "estrellas", title: "Cinco estrellas escondidas", hint: "Hay cinco estrellitas doradas perdidas entre las secciones. Mira las esquinas.", story: "Encontraste las cinco estrellas y formaron una constelación." },
  { id: "medianoche", title: "La medianoche", hint: "Solo existe una noche al año, justo a las 12.", story: "Estuviste aquí en el primer minuto de Navidad." },
];

const ASCII_MESSAGES = [["FELIZ", "NAVIDAD"], ["PARA", "TI"], ["PINGUI", "NITA"], ["TE DESEO", "LUZ"]];

export function mountSurprises({ confetti, asciiWindow, reducedMotion }) {
  const chimes = createChimes();
  const keepsake = createKeepsake();
  const book = createSurpriseBook(CATALOG, {
    onComplete() {
      for (let index = 0; index < 6; index += 1) {
        window.setTimeout(() => confetti(window.innerWidth * (0.2 + Math.random() * 0.6), window.innerHeight * 0.4, 44), index * 380);
      }
      chimes.play([[NOTES.C5, 0], [NOTES.E4 * 2, 0.18], [NOTES.G4 * 2, 0.36], [NOTES.C5 * 2, 0.6]], { volume: 0.14, length: 2.4 });
      keepsake({
        image: "assets/image copy 15.png",
        alt: "Los dos ositos se asoman, uno encima del otro.",
        caption: "¡las encontraste todas!",
        text: "Doce sorpresas, doce sonrisas, ojalá. Gracias por recorrer esta noche con tanta curiosidad: así es como se descubren las cosas bonitas.",
      });
    },
  });
  const bears = createBears({ reducedMotion });
  const context = { book, bears, chimes, confetti, keepsake, reducedMotion };
  const sky = mountSky(context);
  const ground = mountGround(context);

  // La ventana ASCII escribe mensajes al tocarla.
  const windowFrame = document.querySelector(".hero-window-frame");
  if (windowFrame && asciiWindow) {
    let messageIndex = 0;
    windowFrame.tabIndex = 0;
    windowFrame.setAttribute("role", "button");
    windowFrame.setAttribute("aria-label", "Asómate a la ventana");
    windowFrame.classList.add("egg-touchable");
    const write = () => {
      asciiWindow.showMessage(ASCII_MESSAGES[messageIndex++ % ASCII_MESSAGES.length]);
      chimes.play([[NOTES.G4, 0], [NOTES.C5, 0.12]], { volume: 0.08 });
      book.discover("ventana");
    };
    windowFrame.addEventListener("click", write);
    windowFrame.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      write();
    });
  }

  listenForSecretWords({
    zoraya: () => sky.writeName("Zoraya"),
    pinguinita: ground.skatePenguin,
    nieve: ground.blizzard,
    trineo: sky.flySleigh,
  }, sky.showAurora);
}
