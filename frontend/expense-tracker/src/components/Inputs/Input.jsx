import { useId, useState } from 'react';
import { FaRegEye, FaRegEyeSlash } from 'react-icons/fa6';

export default function Input({ label, type = 'text', id, ...props }) {
  const generatedId = useId();
  const fieldId = id || generatedId;
  const [visible, setVisible] = useState(false);
  const password = type === 'password';

  return (
    <div>
      <label htmlFor={fieldId} className="theme-text text-sm">{label}</label>
      <div className="input-box">
        <input {...props} id={fieldId} type={password && visible ? 'text' : type}
          className="w-full min-w-0 bg-transparent outline-none" />
        {password && (
          <button type="button" disabled={props.disabled}
            onClick={() => setVisible(previous => !previous)}
            aria-label={visible ? 'Hide password' : 'Show password'}
            aria-controls={fieldId}
            className="theme-text -my-2 -mr-2 rounded-lg p-2 hover:bg-violet-500/10">
            {visible ? <FaRegEyeSlash size={19} /> : <FaRegEye size={19} />}
          </button>
        )}
      </div>
    </div>
  );
}
