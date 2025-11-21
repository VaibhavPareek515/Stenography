from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
from PIL import Image
import io

app = Flask(__name__)
CORS(app)

# -----------------------------
# ENCODING
# -----------------------------
def encode_message_in_image(image: Image.Image, message: str) -> Image.Image:
    binary_message = ''.join(format(ord(c), '08b') for c in message + '####')  # End marker
    img = image.convert('RGB')
    pixels = img.load()

    width, height = img.size
    index = 0

    for y in range(height):
        for x in range(width):
            if index >= len(binary_message):
                return img

            r, g, b = pixels[x, y]
            r = (r & ~1) | int(binary_message[index])
            index += 1
            pixels[x, y] = (r, g, b)

    return img

@app.route('/upload', methods=['POST'])
def upload():
    if 'image' not in request.files or 'message' not in request.form:
        return jsonify({'error': 'Image or message missing'}), 400

    file = request.files['image']
    message = request.form['message']

    image = Image.open(file.stream)
    encoded_image = encode_message_in_image(image, message)

    byte_io = io.BytesIO()
    encoded_image.save(byte_io, format='PNG')
    byte_io.seek(0)

    return send_file(byte_io, mimetype='image/png')


# -----------------------------
# DECODING
# -----------------------------
def decode_message_from_image(image: Image.Image) -> str:
    img = image.convert('RGB')
    pixels = img.load()

    binary_data = ""
    width, height = img.size

    for y in range(height):
        for x in range(width):
            r, g, b = pixels[x, y]
            binary_data += str(r & 1)

    # Convert binary → characters
    decoded = ""
    for i in range(0, len(binary_data), 8):
        byte = binary_data[i:i+8]
        char = chr(int(byte, 2))

        # Stop at end marker
        if decoded.endswith("####"):
            return decoded.replace("####", "")

        decoded += char

    return decoded.replace("####", "")

@app.route('/decode', methods=['POST'])
def decode():
    if 'image' not in request.files:
        return jsonify({'error': 'Image not provided'}), 400

    file = request.files['image']
    image = Image.open(file.stream)

    message = decode_message_from_image(image)
    return jsonify({"message": message})


if __name__ == '__main__':
    app.run(host='0.0.0.0', port=50, debug=True)
