import { useRef, useState } from "react";
import axios from "axios";

const API_BASE = "http://localhost:50";

const randomInRange = (min, max) => Math.random() * (max - min) + min;

const superformulaPoint = (theta, { m, n1, n2, n3, a, b }) => {
    const part1 = Math.pow(Math.abs(Math.cos((m * theta) / 4) / a), n2);
    const part2 = Math.pow(Math.abs(Math.sin((m * theta) / 4) / b), n3);
    const r = Math.pow(part1 + part2, -1 / n1);
    return { x: r * Math.cos(theta), y: r * Math.sin(theta) };
};

const generateOrganicPattern = (ctx, width, height) => {
    const cx = width / 2;
    const cy = height / 2;

    const backgroundGradient = ctx.createLinearGradient(0, 0, width, height);
    backgroundGradient.addColorStop(0, "#050505");
    backgroundGradient.addColorStop(1, "#111827");
    ctx.fillStyle = backgroundGradient;
    ctx.fillRect(0, 0, width, height);

    const textureNoise = ctx.createImageData(width, height);
    for (let i = 0; i < textureNoise.data.length; i += 4) {
        const shade = 5 + Math.random() * 15;
        textureNoise.data[i] = shade;
        textureNoise.data[i + 1] = shade;
        textureNoise.data[i + 2] = shade;
        textureNoise.data[i + 3] = randomInRange(10, 25);
    }
    ctx.putImageData(textureNoise, 0, 0);

    const layerCount = 4;
    for (let layer = 0; layer < layerCount; layer += 1) {
        const params = {
            m: Math.floor(randomInRange(4, 12)),
            n1: randomInRange(0.2, 0.9),
            n2: randomInRange(0.5, 1.5),
            n3: randomInRange(0.5, 1.5),
            a: 1,
            b: 1,
        };

        const hue = randomInRange(180, 320);
        const saturation = randomInRange(40, 80);
        const lightness = randomInRange(40, 65);
        const alpha = 0.35;

        ctx.beginPath();
        const steps = 600;
        for (let i = 0; i <= steps; i += 1) {
            const theta = (i / steps) * Math.PI * 2;
            const point = superformulaPoint(theta, params);
            const wobble = 1 + Math.sin(theta * randomInRange(4, 10)) * 0.05;
            const scale = randomInRange(60, 90) * wobble;
            const x = cx + point.x * scale * (1 + layer * 0.15);
            const y = cy + point.y * scale * (1 + layer * 0.15);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fillStyle = `hsla(${hue}, ${saturation}%, ${lightness}%, ${alpha})`;
        ctx.filter = `blur(${randomInRange(2, 6)}px)`;
        ctx.fill();
    }

    ctx.filter = "none";
    ctx.globalCompositeOperation = "lighter";

    ctx.beginPath();
    const sparkleCount = 30;
    for (let i = 0; i < sparkleCount; i += 1) {
        const x = randomInRange(0, width);
        const y = randomInRange(0, height);
        const radius = randomInRange(1, 3);
        const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius * 4);
        gradient.addColorStop(0, "rgba(255,255,255,0.5)");
        gradient.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(x, y, radius * 4, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.globalCompositeOperation = "source-over";
};

export function CanvasEncoder() {
    const canvasRef = useRef(null);
    const [message, setMessage] = useState("");
    const [encodedImageUrl, setEncodedImageUrl] = useState(null);
    const [isUploading, setIsUploading] = useState(false);
    const [error, setError] = useState("");

    const generateCanvasImage = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext("2d");
        generateOrganicPattern(ctx, canvas.width, canvas.height);
    };

    const sendToServer = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        canvas.toBlob(async (blob) => {
            if (!blob) return;
            const formData = new FormData();
            formData.append("image", blob, "generated.png");
            formData.append("message", message);

            try {
                setIsUploading(true);
                setError("");
                const res = await axios.post(`${API_BASE}/upload`, formData, {
                    responseType: "blob",
                });

                const url = URL.createObjectURL(res.data);
                setEncodedImageUrl(url);
            } catch (err) {
                setError(err?.message || "Failed to encode message.");
            } finally {
                setIsUploading(false);
            }
        });
    };

    return (
        <section className="panel">
            <h2>Encode Message</h2>

            <p>Generate a new canvas image and upload it with your secret message.</p>

            <label className="field">
                <span>Secret message</span>
                <input
                    type="text"
                    placeholder="Enter secret message"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                />
            </label>

            <canvas
                ref={canvasRef}
                width={220}
                height={220}
                style={{ border: "1px solid rgba(255,255,255,0.1)", marginTop: "1rem", borderRadius: "1rem" }}
            />

            <div className="actions">
                <button onClick={generateCanvasImage}>Generate Image</button>
                <button onClick={sendToServer} disabled={isUploading}>
                    {isUploading ? "Encoding..." : "Encode & Upload"}
                </button>
            </div>

            {error && <p className="error">{error}</p>}

            {encodedImageUrl && (
                <div className="result">
                    <h3>Encoded Image</h3>
                    <img src={encodedImageUrl} width={220} height={220} alt="encoded" />
                    <a href={encodedImageUrl} download="encoded.png">
                        Download encoded image
                    </a>
                </div>
            )}
        </section>
    );
}

export function CanvasDecoder() {
    const [decodedMessage, setDecodedMessage] = useState("");
    const [decodeFile, setDecodeFile] = useState(null);
    const [isDecoding, setIsDecoding] = useState(false);
    const [error, setError] = useState("");
    const [isDragging, setIsDragging] = useState(false);

    const handleFileSelection = (file) => {
        if (!file) {
            setDecodeFile(null);
            setError("Please choose a PNG file to decode.");
            return;
        }
        if (file.type !== "image/png") {
            setDecodeFile(null);
            setError("Only PNG files are supported.");
            return;
        }
        setError("");
        setDecodedMessage("");
        setDecodeFile(file);
    };

    const decodeImage = async () => {
        if (!decodeFile) {
            setError("Please choose a PNG file to decode.");
            return;
        }

        const formData = new FormData();
        formData.append("image", decodeFile);

        try {
            setIsDecoding(true);
            setError("");
            const res = await axios.post(`${API_BASE}/decode`, formData);
            setDecodedMessage(res.data.message);
        } catch (err) {
            setError(err?.message || "Failed to decode message.");
            setDecodedMessage("");
        } finally {
            setIsDecoding(false);
        }
    };

    return (
        <section className="panel">
            <h2>Decode Message</h2>

            <p>Select an encoded PNG to recover its hidden message.</p>

            <div
                className={`drop-zone ${isDragging ? "dragging" : ""}`}
                onDragOver={(e) => e.preventDefault()}
                onDragEnter={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                }}
                onDragLeave={(e) => {
                    if (e.target === e.currentTarget) {
                        setIsDragging(false);
                    }
                }}
                onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    handleFileSelection(e.dataTransfer.files?.[0]);
                }}
                onClick={() => {
                    const input = document.createElement("input");
                    input.type = "file";
                    input.accept = "image/png";
                    input.onchange = (event) => {
                        const file = event.target.files?.[0];
                        handleFileSelection(file);
                    };
                    input.click();
                }}
            >
                {decodeFile ? (
                    <>
                        <strong>{decodeFile.name}</strong>
                        <span>Ready to decode</span>
                    </>
                ) : (
                    <>
                        <strong>Drag & Drop PNG here</strong>
                        <span>or click to browse</span>
                    </>
                )}
            </div>

            <div className="actions">
                <button onClick={decodeImage} disabled={isDecoding}>
                    {isDecoding ? "Decoding..." : "Decode"}
                </button>
            </div>

            {error && <p className="error">{error}</p>}

            {decodedMessage && (
                <div className="result">
                    <h3>Decoded Message</h3>
                    <p>{decodedMessage}</p>
                </div>
            )}
        </section>
    );
}

export default CanvasEncoder;
