import { useState, useEffect, useRef } from "react";
import Modal from "react-modal";
import Confetti from "react-confetti";
import giftbox from "../../images/gift-nyx.png";
import drumrollSound from "../../assets/sounds/drumroll.mp3";
import winnerSound from "../../assets/sounds/winners_W9Cpenj.mp3";

Modal.setAppElement("#root");

export const RandomNamePicker = () => {
  const [names, setNames] = useState(() => {
    const savedNames = JSON.parse(localStorage.getItem("names"));
    return savedNames || [];
  });

  const [winners, setWinners] = useState(() => {
    const saved = JSON.parse(localStorage.getItem("winners"));
    return saved || [];
  });

  const [textAreaValue, setTextAreaValue] = useState(() => {
    const savedNames = JSON.parse(localStorage.getItem("names"));
    return savedNames ? savedNames.join("\n") : "";
  });

  const [pickedName, setPickedName] = useState("");
  const [pickedNames, setPickedNames] = useState([]);
  const [pickFive, setPickFive] = useState(false);
  const [isRolling, setIsRolling] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showTextarea, setShowTextarea] = useState(false);
  const [rollingName, setRollingName] = useState("");
  const [isFullscreen, setIsFullscreen] = useState(false);
  // Lazy initializers: create each Audio element once, not on every render.
  const [audio] = useState(() => {
    const el = new Audio(drumrollSound);
    el.preload = "auto";
    el.loop = true;
    return el;
  });
  const [winnerAudio] = useState(() => {
    const el = new Audio(winnerSound);
    el.preload = "auto";
    return el;
  });
  const rollTimeoutRef = useRef(null);

  // play() returns a promise; a rejected one (e.g. blocked by the browser's
  // autoplay policy) used to fail silently. Log it so it's visible.
  const playSound = (el) => {
    const result = el.play();
    if (result && result.catch) {
      result.catch((error) => console.warn("Sound could not play:", error));
    }
  };

  // Safari/iOS only let an audio element play if it was first started inside
  // a user gesture. The winner sound plays ~3s after the click (outside the
  // gesture), so "unlock" it during the click by playing it muted, then stop it.
  const unlockAudio = (el) => {
    el.muted = true;
    const result = el.play();
    const reset = () => {
      el.pause();
      el.currentTime = 0;
      el.muted = false;
    };
    if (result && result.then) {
      result.then(reset, reset);
    } else {
      reset();
    }
  };
  const finishRollRef = useRef(null);

  useEffect(() => {
    localStorage.setItem("names", JSON.stringify(names));
    localStorage.setItem("winners", JSON.stringify(winners));
    setTextAreaValue(names.join("\n"));
  }, [names, winners]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
    } catch (error) {
      console.error("Unable to change fullscreen mode:", error);
    }
  };

  const handleTextAreaChange = (e) => {
    setTextAreaValue(e.target.value);
  };

  const updateNames = () => {
    const inputNames = textAreaValue
      .split(/[\n,]+/)
      .map((name) => name.trim())
      .filter((name) => name !== "");
    setNames(inputNames);
    setShowTextarea(false);
  };

  const handleRoll = () => {
    if (names.length === 0) return;

    setIsRolling(true);
    audio.currentTime = 0;
    playSound(audio); // Start playing the drumroll sound
    unlockAudio(winnerAudio);

    const duration = 2500;
    let timeElapsed = 0;
    let currentSpeed = 1;

    const finishRoll = () => {
      if (!finishRollRef.current) return;

      finishRollRef.current = null;
      clearTimeout(rollTimeoutRef.current);
      rollTimeoutRef.current = null;

      const remainingNames = [...names];
      const selectedNames = [];
      const drawCount = pickFive ? Math.min(5, remainingNames.length) : 1;

      for (let index = 0; index < drawCount; index += 1) {
        const randomIndex = Math.floor(Math.random() * remainingNames.length);
        selectedNames.push(remainingNames.splice(randomIndex, 1)[0]);
      }

      setPickedName(selectedNames[0]);
      setPickedNames(selectedNames);
      setRollingName(selectedNames[selectedNames.length - 1]);
      setNames(remainingNames);

      setIsRolling(false);
      audio.pause();
      audio.currentTime = 0;

      setIsModalOpen(true);
      setWinners((prev) => [...selectedNames, ...prev]);
      winnerAudio.pause();
      winnerAudio.currentTime = 0;
      winnerAudio.muted = false;
      playSound(winnerAudio);
    };

    finishRollRef.current = finishRoll;

    const roll = () => {
      if (timeElapsed >= duration) {
        finishRoll();
        return;
      }

      const randomIndex = Math.floor(Math.random() * names.length);
      setRollingName(names[randomIndex]);

      timeElapsed += currentSpeed;
      currentSpeed += (100 - currentSpeed) / 10;
      rollTimeoutRef.current = setTimeout(roll, currentSpeed);
    };

    roll();
  };

  const handleStopRoll = () => {
    if (!finishRollRef.current) return;

    finishRollRef.current = null;
    clearTimeout(rollTimeoutRef.current);
    rollTimeoutRef.current = null;
    setIsRolling(false);
    setRollingName("");
    audio.pause();
    audio.currentTime = 0;
  };

  const closeModal = () => setIsModalOpen(false);

  const resetWinners = () => {
    setWinners([]);
    localStorage.removeItem("winners");
  };

  return (
    <div className="flex flex-col items-center justify-start py-6 px-4 min-h-screen w-full max-w-md mx-auto">
      <button
        type="button"
        onClick={toggleFullscreen}
        className="fixed top-4 right-4 z-30 flex h-10 w-10 items-center justify-center rounded-full border border-white/60 bg-white/90 text-gray-800 shadow-md hover:bg-white focus:outline-none focus:ring-2 focus:ring-green-500"
        aria-label={isFullscreen ? "Exit full screen" : "Enter full screen"}
        title={isFullscreen ? "Exit full screen" : "Enter full screen"}
      >
        {isFullscreen ? (
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-5 w-5"
          >
            <path d="M8 3v5H3" />
            <path d="M16 3v5h5" />
            <path d="M8 21v-5H3" />
            <path d="M16 21v-5h5" />
          </svg>
        ) : (
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-5 w-5"
          >
            <path d="M8 3H3v5" />
            <path d="M16 3h5v5" />
            <path d="M8 21H3v-5" />
            <path d="M16 21h5v-5" />
          </svg>
        )}
      </button>

      <div className="mt-24 md:mt-[25rem] flex h-52 w-full items-center justify-center overflow-hidden md:h-56">
        {isRolling ? (
          <div className="flex w-full flex-col items-center gap-2">
            <div
              className="max-h-full w-full overflow-y-auto break-words rounded-xl bg-gray-200 px-4 py-3 text-center text-4xl leading-tight md:text-5xl"
              style={{
                fontFamily: "'Mountains of Christmas', cursive",
                color: "#c62828",
              }}
            >
              {rollingName || "✨ Choosing..."}
            </div>
            <button
              type="button"
              onClick={handleStopRoll}
              className="rounded-full bg-red-700 px-5 py-2 font-bold text-white shadow hover:bg-red-800 focus:outline-none focus:ring-2 focus:ring-red-500"
            >
              Stop roll
            </button>
          </div>
        ) : (
          <button
            onClick={handleRoll}
            className="rounded-full p-3 transition-transform hover:scale-105 focus:outline-none"
          >
            <img src={giftbox} alt="Christmas gift" className="h-40 md:h-44" />
          </button>
        )}
      </div>

      <div className="mt-2 flex flex-col items-center">
        <div className="text-center mb-2">
          <span className="text-sm font-bold underline text-gray-700">
            Recent Winners
          </span>
          {winners.length > 0 && (
            <button
              onClick={resetWinners}
              className="ml-2 text-xs underline"
              style={{ color: "#d32f2f" }}
            >
              Reset All
            </button>
          )}
          <label className="ml-3 inline-flex items-center gap-1 text-xs text-gray-700">
            <input
              type="checkbox"
              checked={pickFive}
              onChange={(event) => setPickFive(event.target.checked)}
            />
            Pick 5
          </label>
        </div>
        {winners.length > 0 && (
          <div className="bg-gray-100 rounded-lg p-3 border border-gray-300 max-w-[320px] w-full max-h-[40vh] overflow-y-auto">
            {winners.map((name, index) => (
              <div
                key={index}
                className="py-1 text-base text-center break-words px-1"
                style={{
                  fontFamily: "'Mountains of Christmas', cursive",
                  color: "#1b5e20",
                }}
              >
                🎅🏼🎁 {name}
              </div>
            ))}
          </div>
        )}
      </div>

      <button
        onClick={() => setShowTextarea((prev) => !prev)}
        className="mt-4 text-sm font-bold underline text-gray-700 hover:text-gray-900"
      >
        {showTextarea ? "Hide Names" : "Edit Names"}
      </button>

      {showTextarea && (
        <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 mt-4 w-full max-w-xs p-4">
          <div className="bg-white rounded-xl shadow-lg p-4 border w-full max-w-xs">
            <textarea
              value={textAreaValue}
              onChange={handleTextAreaChange}
              placeholder="Enter names (one per line or comma-separated)"
              className="w-full border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 resize-none"
              rows="5"
              style={{
                fontFamily: "'Patrick Hand', cursive",
                fontSize: "1rem",
              }}
            />
            <button
              onClick={updateNames}
              className="mt-3 w-full py-2.5 rounded-lg font-bold"
              style={{
                backgroundColor: "#2e7d32",
                color: "white",
              }}
            >
              Update Names
            </button>
          </div>
        </div>
      )}

      {/* Modal */}
      <Modal
        isOpen={isModalOpen}
        onRequestClose={closeModal}
        className="bg-white rounded-2xl shadow-xl px-6 py-5 mx-auto max-w-sm outline-none relative z-50"
        overlayClassName="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-40"
      >
        <div className="text-center">
          <h2
            className="text-2xl mb-2"
            style={{
              fontFamily: "'Mountains of Christmas', cursive",
              color: "#d32f2f",
            }}
          >
            🎉 Congratulations Ho Ho Ho! 🎄
          </h2>
          {pickedNames.length > 1 ? (
            <div className="py-2">
              {pickedNames.map((name, index) => (
                <h1
                  key={`${name}-${index}`}
                  className="p-1 text-3xl md:text-4xl font-black break-words"
                  style={{
                    fontFamily: "'Mountains of Christmas', cursive",
                    color: "#1b5e20",
                  }}
                >
                  {name}
                </h1>
              ))}
            </div>
          ) : (
            <h1
              className="p-3 text-5xl md:text-6xl font-black"
              style={{
                fontFamily: "'Mountains of Christmas', cursive",
                color: "#1b5e20",
              }}
            >
              {pickedName}
            </h1>
          )}

          <div className="fixed inset-0 pointer-events-none -z-10">
            <Confetti
              width={typeof window !== "undefined" ? window.innerWidth : 500}
              height={typeof window !== "undefined" ? window.innerHeight : 800}
              numberOfPieces={200}
              gravity={0.05}
              opacity={0.85}
              recycle={true}
              colors={["#d32f2f", "#1b5e20", "#ffd700", "#ffffff"]}
            />
          </div>

          <button
            onClick={closeModal}
            className="mt-3 px-5 py-1.5 rounded-full font-bold text-sm"
            style={{
              fontFamily: "'Patrick Hand', cursive",
              backgroundColor: "#c62828",
              color: "white",
            }}
          >
            Close
          </button>
        </div>
      </Modal>
    </div>
  );
};
