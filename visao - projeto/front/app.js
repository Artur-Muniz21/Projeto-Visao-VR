const socket = new WebSocket("ws://127.0.0.1:8765");

const avatars = {};

socket.onopen = () => console.log("✅ Conectado");
socket.onerror = (e) => console.log("❌ Erro:", e);
socket.onclose = () => console.log("⚠️ Fechou");

socket.onmessage = (event) => {
  const pessoas = JSON.parse(event.data);
  const idsAtuais = [];

  pessoas.forEach(p => {
    idsAtuais.push(p.id);

    let avatar = avatars[p.id];

    // 🔹 Criar avatar
    if (!avatar) {
      avatar = document.createElement("a-entity");

      // 🔥 CABEÇA
const head = document.createElement("a-sphere");
head.setAttribute("radius", "0.25");
head.setAttribute("color", randomColor());
head.setAttribute("position", "0 0.6 0");

// 🔥 CORPO
const body = document.createElement("a-cylinder");
body.setAttribute("radius", "0.15");
body.setAttribute("height", "0.6");
body.setAttribute("color", "#555");
body.setAttribute("position", "0 0.2 0");

// 🔥 OLHOS (detalhe top)
const eye1 = document.createElement("a-sphere");
eye1.setAttribute("radius", "0.03");
eye1.setAttribute("color", "#000");
eye1.setAttribute("position", "0.08 0.65 0.22");

const eye2 = document.createElement("a-sphere");
eye2.setAttribute("radius", "0.03");
eye2.setAttribute("color", "#000");
eye2.setAttribute("position", "-0.08 0.65 0.22");

// Adicionar tudo
avatar.appendChild(head);
avatar.appendChild(body);
avatar.appendChild(eye1);
avatar.appendChild(eye2);

      const text = document.createElement("a-text");
      text.setAttribute("value", p.name || "Desconhecido");
      text.setAttribute("position", "0 0.6 0");
      text.setAttribute("align", "center");
      text.setAttribute("color", "#FFFFFF");
      text.setAttribute("shader", "msdf");
      text.setAttribute("side", "double");
      text.setAttribute("scale", "1.5 1.5 1.5");

      avatar.appendChild(text);

      document.querySelector("a-scene").appendChild(avatar);

      // 🔥 posição inicial
      avatar.currentPosition = { x: 0, y: 0, z: -3 };

      avatars[p.id] = avatar;
    }

    // 🔹 Atualizar nome
    const text = avatar.querySelector("a-text");
    text.setAttribute("value", p.name || "Desconhecido");

    // 🔥 Conversão coordenadas
    const targetX = (p.x - 0.5) * 4;
    const targetY = (0.5 - p.y) * 2.5;
    const targetZ = -Math.min(5, Math.max(1.5, 20000 / (p.size + 1)));

    // 🔥 SMOOTH (LERP)
    const lerp = 0.2;

    avatar.currentPosition.x += (targetX - avatar.currentPosition.x) * lerp;
    avatar.currentPosition.y += (targetY - avatar.currentPosition.y) * lerp;
    avatar.currentPosition.z += (targetZ - avatar.currentPosition.z) * lerp;

    avatar.setAttribute(
      "position",
      `${avatar.currentPosition.x} ${avatar.currentPosition.y} ${avatar.currentPosition.z}`
    );

    // 🔥 LookAt menos frequente
    if (Math.random() < 0.2) {
      const camera = document.querySelector("#camera");
      if (camera) {
        avatar.object3D.lookAt(camera.object3D.position);
      }
    }
  });

  // 🔹 Remover quem saiu
  Object.keys(avatars).forEach(id => {
    if (!idsAtuais.includes(parseInt(id))) {
      avatars[id].remove();
      delete avatars[id];
    }
  });
};

function randomColor() {
  return "#" + Math.floor(Math.random() * 16777215).toString(16);
}