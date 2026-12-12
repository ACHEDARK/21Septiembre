// Textos e ilustraciones que forman esta pequeña historia navideña.
// Las imágenes de los osos se muestran como personajes (polaroids, ventana,
// sello y tarjetas); el paisaje se dibuja en SVG desde src/christmas-art.js.
export const christmasConfig = {
  recipientName: "",
  senderName: "Siempre, siempre para ti, mi Pinguinita.",
  openingGreeting: "Una noche guardada con cariño.",
  heroMessage:
    "Aunque hoy cada quien siga su camino, sigues siendo alguien muy especial para mí. Quería dejarte una noche pequeña, unas palabras suaves y sorpresas para abrir sin prisa.",
  heroSignoff: "Con cariño, y con calma.",
  letter: {
    greeting: "En esta noche de Navidad",
    message:
      "Solo quería dejarte algo sencillo: gracias por lo bonito que compartimos. Aunque hoy cada quien siga su camino, deseo que esta noche te encuentre rodeada de calma, cariño y pequeñas razones para sonreír. No hace falta responder; quería que supieras que sigues siendo alguien muy especial para mí.",
  },
  memories: [
    {
      image: "assets/image copy 6.png",
      alt: "Ilustración de dos personajes que recorren juntos un paisaje nevado en un trineo.",
      caption: "Un paseo entre copos",
      note: "Una escena tranquila para mirar despacio.",
    },
    {
      image: "assets/bear-snow-globe.webp",
      alt: "Dos ositos con gorro y regalos sentados en una banca dentro de una esfera de nieve, junto a un árbol de Navidad con estrella.",
      caption: "Una estrella para el árbol",
      note: "Que siempre encuentres una luz amable.",
    },
    {
      image: "assets/image copy 17.png",
      alt: "Ilustración de un osito con una estrella bajo el cielo nocturno.",
      caption: "Una luz en el camino",
      note: "Un brillo pequeño para acompañar el camino.",
    },
  ],
  gifts: [
    {
      title: "Un respiro",
      hint: "Para esos días que pesan",
      image: "assets/image copy 2.png",
      alt: "Un osito panda con gorro navideño abraza una manzana roja.",
      caption: "Una pausa tibia",
      message:
        "Ojalá esta noche te regale una pausa tibia. No tienes que resolverlo todo ahora: también mereces descansar, respirar hondo y dejar que el mundo espere un momento.",
    },
    {
      title: "Un deseo sereno",
      hint: "Para lo que viene",
      image: "assets/image copy 3.png",
      alt: "Un adorno de cristal con un osito café colgado de una rama de pino.",
      caption: "Para lo que viene",
      message:
        "Deseo que encuentres lugares donde puedas ser tú, personas que te cuiden bonito y días que se sientan un poco más livianos. Lo mereces sin tener que demostrar nada.",
    },
    {
      title: "Una luz propia",
      hint: "Para guardar contigo",
      image: "assets/image copy 5.png",
      alt: "Un osito panda baila en la punta de un árbol con dos estrellas en las manos.",
      caption: "Tu propia luz",
      message:
        "Aunque la vida cambie y cada quien siga su camino, hay cariño que puede quedarse en paz. Que nunca te falte una luz propia para encontrar tu rumbo, a tu ritmo.",
    },
  ],
  hiddenGift: {
    title: "La sorpresa que faltaba",
    image: "assets/image copy 19.png",
    alt: "El osito café le ofrece una estrella brillante al osito panda junto a una flor amarilla.",
    caption: "Para ti, la estrella",
    message:
      "Mi deseo para ti es sencillo: que la vida te devuelva mucho de todo lo bonito que sabes dar. Y que, entre tantas luces, siempre reconozcas la tuya.",
  },
  wishes: [
    "Que encuentres calma donde más la necesitas.",
    "Que alguien te recuerde lo mucho que vales.",
    "Que lo nuevo te trate con ternura.",
    "Que nunca te falte una razón pequeña para sonreír.",
  ],
  finalMessage:
    "Aunque nuestros caminos sigan por separado, guardo con cariño lo bueno y deseo que te encuentres con mucha luz.",
  specialDate: { month: 12, day: 25 },
  musicSrc: "",
};
