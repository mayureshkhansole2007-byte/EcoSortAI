from flask import Flask, request, jsonify
from flask_cors import CORS
import base64
import io
import numpy as np
import tensorflow as tf
from PIL import Image

app = Flask(__name__)
CORS(app)

# Load the trained model
# model = tf.keras.models.load_model('waste_mobile_net.h5')
CLASSES = ['Plastic', 'Metal', 'Paper', 'Glass', 'Organic', 'E-waste']

@app.route('/predict', methods=['POST'])
def predict():
    try:
        data = request.get_json()
        if not data or 'image' not in data:
            return jsonify({"error": "No image data provided"}), 400

        image_data = data['image']
        if "," in image_data:
            image_data = image_data.split(",")[1]
            
        image_bytes = base64.b64decode(image_data)
        
        # 1. Preprocess image for MobileNet
        img = Image.open(io.BytesIO(image_bytes)).convert('RGB')
        img = img.resize((224, 224))
        img_array = np.array(img) / 255.0  # Normalize
        img_array = np.expand_dims(img_array, axis=0)
        
        # 2. Predict using loaded model
        # predictions = model.predict(img_array)
        # class_idx = np.argmax(predictions[0])
        # label = CLASSES[class_idx]
        # confidence = float(predictions[0][class_idx])
        
        # Simulated result for demonstration (uncomment lines above for real usage)
        label = "Plastic"
        confidence = 0.92

        return jsonify({
            "label": label,
            "confidence": confidence,
            "status": "success"
        }), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    app.run(port=5000)
