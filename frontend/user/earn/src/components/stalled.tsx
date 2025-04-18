import { motion } from "framer-motion";

const Stalled = ({ text, effect = 0, delay = 0, fontSize = 24 }: { 
  text: string; 
  effect?: number; 
  delay?: number; 
  fontSize?: number; 
}) => {
  // Define effect animations mapped to integers
  const effects = [
    { opacity: [0, 1], y: [10, 0] }, // 0: Fade-in from bottom (default)
    { x: [-20, 0], opacity: [0, 1] }, // 1: Slide-in from left
    { scale: [0.5, 1], opacity: [0, 1] }, // 2: Scaling up
  ];

  // Ensure effect index is valid
  const chosenEffect = effects[effect] || effects[0];

  return (
    <div>
      <div style={{ display: "flex", gap: "4px" }}>
        {text.split("").map((char, index) => (
          <motion.span
            key={index}
            initial="hidden"
            animate="visible"
            style={{ fontSize: `${fontSize}px` }} // Font size passed as prop
            variants={{
              hidden: { opacity: 0 },
              visible: {
                ...chosenEffect,
                transition: { duration: 0.5, delay: delay + index * 0.1, repeat: 0, repeatDelay: 1 },
              },
            }}
          >
            {char}
          </motion.span>
        ))}
      </div>
    </div>
  );
};

export default Stalled;
