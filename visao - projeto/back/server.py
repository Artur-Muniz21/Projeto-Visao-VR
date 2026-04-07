import asyncio
import websockets
import json
import cv2
import face_recognition
import os

# ==============================
# 🔹 Carregar rostos conhecidos
# ==============================

known_encodings = []
known_names = []

pasta_pessoas = "pessoas"

for file in os.listdir(pasta_pessoas):
    caminho = os.path.join(pasta_pessoas, file)
    img = face_recognition.load_image_file(caminho)
    encodings = face_recognition.face_encodings(img)

    if encodings:
        known_encodings.append(encodings[0])
        known_names.append(file.split(".")[0])

print("Pessoas carregadas:", known_names)

# ==============================
# 🔹 WebSocket + Câmera
# ==============================

async def stream(websocket):
    cap = cv2.VideoCapture(0, cv2.CAP_DSHOW)

    process_this_frame = True
    frame_count = 0

    while True:
        ret, frame = cap.read()
        if not ret:
            break

        height, width, _ = frame.shape

        # Converter BGR → RGB
        rgb_frame = frame[:, :, ::-1]

        # 🔥 REDUZ MUITO o processamento
        small_frame = cv2.resize(rgb_frame, (0, 0), fx=0.25, fy=0.25)

        pessoas = []

        if process_this_frame:
            frame_count += 1

            # Detectar rostos
            face_locations = face_recognition.face_locations(small_frame, model="hog")

            face_encodings = []
            try:
                if face_locations:
                    face_encodings = face_recognition.face_encodings(small_frame, face_locations)
            except Exception as e:
                print("Erro encoding:", e)

            for i, ((top, right, bottom, left), face_encoding) in enumerate(zip(face_locations, face_encodings)):

                # 🔥 Reconhecimento só a cada 10 frames
                name = "Desconhecido"
                if frame_count % 10 == 0:
                    matches = face_recognition.compare_faces(known_encodings, face_encoding)
                    if True in matches:
                        index = matches.index(True)
                        name = known_names[index]

                # 🔥 Corrigir escala (x4)
                x = left * 4
                y = top * 4
                w = (right - left) * 4
                h = (bottom - top) * 4

                x_norm = float(x / width)
                y_norm = float(y / height)
                size = int(w * h)

                pessoas.append({
                    "id": int(i),
                    "x": x_norm,
                    "y": y_norm,
                    "size": size,
                    "name": name
                })

                # Desenhar retângulo (debug)
                cv2.rectangle(frame, (x, y), (x + w, y + h), (0, 255, 0), 2)

            # Enviar dados
            await websocket.send(json.dumps(pessoas))

        process_this_frame = not process_this_frame

        cv2.imshow("Camera", frame)

        if cv2.waitKey(1) & 0xFF == 27:
            break

        await asyncio.sleep(0.03)

    cap.release()
    cv2.destroyAllWindows()


async def main():
    async with websockets.serve(stream, "0.0.0.0", 8765):
        print("Servidor WebSocket rodando em ws://localhost:8765")
        await asyncio.Future()


asyncio.run(main())