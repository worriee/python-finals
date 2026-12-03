import base64
import os
import secrets

from flask import Flask, abort, jsonify, render_template, request, send_file, url_for

import db

TEMPLATES = {
    "classic-strip": {"label": "Classic Strip", "layout": "strip",
                      "orientation": "portrait", "size": "2 x 6 in",
                      "width": 600, "height": 1800, "slots": 4},
    "polaroid": {"label": "Polaroid", "layout": "polaroid",
                 "orientation": "portrait", "size": "4 x 6 in",
                 "width": 1200, "height": 1800, "slots": 1},
    "grid-2x2": {"label": "Grid 2x2", "layout": "grid",
                 "orientation": "portrait", "size": "4 x 4 in",
                 "width": 1200, "height": 1200, "slots": 4},
    "film-roll": {"label": "Film Roll", "layout": "film",
                  "orientation": "landscape", "size": "6 x 2 in",
                  "width": 1800, "height": 600, "slots": 4},
}

DATA_URL_PREFIX = "data:image/png;base64,"
MAX_IMAGE_BYTES = 12 * 1024 * 1024

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 16 * 1024 * 1024
app.config["DATABASE"] = os.path.join(app.instance_path, "mpb.sqlite")
app.config["UPLOAD_DIR"] = os.path.join(app.static_folder, "uploads")

os.makedirs(app.instance_path, exist_ok=True)
os.makedirs(app.config["UPLOAD_DIR"], exist_ok=True)
db.init_db(app.config["DATABASE"])


@app.get("/")
def index():
    return render_template("booth.html", templates=TEMPLATES)


@app.post("/api/save")
def save_session():
    if not request.is_json:
        return jsonify(error="Expected a JSON body."), 400

    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify(error="Expected a JSON body."), 400

    template_id = data.get("template")
    template = TEMPLATES.get(template_id)
    if template is None:
        return jsonify(error="Unknown template."), 400

    orientation = data.get("orientation", template["orientation"])
    if orientation not in ("portrait", "landscape"):
        return jsonify(error="Unknown orientation."), 400
    size = template["size"]
    if orientation != template["orientation"]:
        size = " x ".join(reversed(size.replace(" in", "").split(" x "))) + " in"
    requested_size = data.get("size")
    if isinstance(requested_size, str) and len(requested_size) <= 24:
        size = requested_size

    image = data.get("image")
    if not isinstance(image, str) or not image.startswith(DATA_URL_PREFIX):
        return jsonify(error="Expected a PNG data URL."), 400

    try:
        png = base64.b64decode(image[len(DATA_URL_PREFIX):], validate=True)
    except ValueError:
        return jsonify(error="Image data is not valid base64."), 400

    if not png:
        return jsonify(error="Image is empty."), 400
    if len(png) > MAX_IMAGE_BYTES:
        return jsonify(error="Image is too large."), 400

    code = secrets.token_hex(3).upper()
    while db.get_session(app.config["DATABASE"], code) is not None:
        code = secrets.token_hex(3).upper()

    filename = code + ".png"
    path = os.path.join(app.config["UPLOAD_DIR"], filename)
    with open(path, "wb") as file:
        file.write(png)

    try:
        db.create_session(
            app.config["DATABASE"],
            code,
            template_id,
            orientation,
            size,
            filename,
        )
    except Exception:
        os.remove(path)
        return jsonify(error="Could not save the session."), 500

    return jsonify(code=code, share_url=url_for("share", code=code))


@app.get("/s/<code>")
def share(code):
    record = db.get_session(app.config["DATABASE"], code)
    if record is None:
        abort(404)
    image_url = url_for("static", filename="uploads/" + record["final_image"])
    return render_template("share.html", record=record, image_url=image_url)


@app.get("/download/<code>")
def download(code):
    record = db.get_session(app.config["DATABASE"], code)
    if record is None:
        abort(404)
    path = os.path.join(app.config["UPLOAD_DIR"], record["final_image"])
    return send_file(
        path,
        mimetype="image/png",
        as_attachment=True,
        download_name=code + ".png",
    )


@app.errorhandler(404)
def not_found(error):
    return render_template("404.html"), 404


if __name__ == "__main__":
    app.run(debug=True)
