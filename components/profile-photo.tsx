import Image from "next/image";
import { useRef, useState } from "react";
import s from "./account.module.css";

async function thumbnail(file: File) {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 8 * 1024 * 1024)
    throw Error();
  const image = await createImageBitmap(file);
  try {
    const side = Math.min(image.width, image.height);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 384;
    const context = canvas.getContext("2d", {alpha: false});
    if (!context) throw Error();
    context.fillStyle = "#fff";
    context.fillRect(0, 0, 384, 384);
    context.drawImage(image, (image.width-side)/2, (image.height-side)/2, side, side, 0, 0, 384, 384);
    return canvas.toDataURL("image/jpeg", 0.9).split(",")[1];
  } finally {
    image.close();
  }
}

export default function ProfilePhoto({initial, initials, onEdit, onProcessing}: {
  initial: string; initials: string; onEdit: () => void; onProcessing: (value: boolean) => void;
}) {
  const picker = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<string>();
  const [problem, setProblem] = useState(false);
  const photo = draft ?? initial;

  async function select(file: File) {
    setProblem(false);
    onProcessing(true);
    try {
      setDraft(await thumbnail(file));
      onEdit();
    } catch {
      setProblem(true);
    } finally {
      onProcessing(false);
    }
  }

  return <div>
    <div className={s.portrait}>
      {photo ? <Image unoptimized src={"data:image/jpeg;base64," + photo} width={80} height={80} alt="Profile photo"/>
        : <span aria-hidden="true">{initials}</span>}
      <div>
        <input hidden ref={picker} type="file" aria-label="Choose profile photo" accept="image/jpeg,image/png,image/webp"
          onChange={event => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void select(file);
          }}/>
        <button className="text-btn" type="button" onClick={() => picker.current?.click()}>
          {photo ? "Change photo" : "Add profile photo"}
        </button>
        {photo && <button type="button" className="text-btn" onClick={() => {
          setDraft(""); setProblem(false); onEdit();
        }}>Remove photo</button>}
        <small>JPG, PNG or WebP · Up to 8 MB</small>
      </div>
    </div>
    {draft !== undefined && <input type="hidden" name="avatar" value={draft}/>}
    {problem && <p role="alert">Couldn’t read that photo. Choose a JPG, PNG or WebP up to 8 MB.</p>}
  </div>;
}
