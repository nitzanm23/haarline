/**
 * HaarLine: taking a photo with the device's camera.
 *
 * The video never leaves the page: one frame is drawn onto a canvas and the stream is stopped
 * as soon as the photo is taken or the dialog is closed.
 */

export class Camera {
  private stream: MediaStream | null = null;

  constructor(
    private dialog: HTMLDialogElement,
    private video: HTMLVideoElement,
    private note: HTMLElement,
    private shoot: HTMLButtonElement,
  ) {
    dialog.addEventListener("close", () => this.stop());
  }

  static supported(): boolean {
    return (
      typeof navigator !== "undefined" &&
      Boolean(navigator.mediaDevices?.getUserMedia)
    );
  }

  async open() {
    this.note.textContent = "Waiting for the camera…";
    this.shoot.disabled = true;
    this.dialog.showModal();
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 1280 },
          height: { ideal: 1280 },
        },
        audio: false,
      });
      this.video.srcObject = this.stream;
      await this.video.play();
      this.note.textContent = "Look at the camera, then take the photo.";
      this.shoot.disabled = false;
    } catch (error) {
      const denied =
        error instanceof DOMException && error.name === "NotAllowedError";
      this.note.textContent = denied
        ? "The camera was blocked. Allow it in the browser's site settings, or upload a photo."
        : "No camera could be opened. Upload a photo instead.";
    }
  }

  /** The current frame as a PNG, or null if the camera is not running */
  async capture(): Promise<Blob | null> {
    const { videoWidth: width, videoHeight: height } = this.video;
    if (!this.stream || !width || !height) return null;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) return null;
    // Flip it like the preview, so the photo looks the way it did on screen
    context.translate(width, 0);
    context.scale(-1, 1);
    context.drawImage(this.video, 0, 0, width, height);
    return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  }

  close() {
    this.dialog.close();
  }

  private stop() {
    for (const track of this.stream?.getTracks() ?? []) track.stop();
    this.stream = null;
    this.video.srcObject = null;
  }
}
