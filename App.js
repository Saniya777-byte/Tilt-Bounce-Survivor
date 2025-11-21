import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, Dimensions, TouchableWithoutFeedback } from "react-native";
import { Accelerometer } from "expo-sensors";

const { width: W, height: H } = Dimensions.get("window");

const BALL = 40;
const PLAT_W = 100;
const PLAT_H = 15;
const GRAV = 2.5;

export default function App() {
  const [x, setX] = useState(W / 2 - BALL / 2);
  const [y, setY] = useState(H - BALL - 100);
  const [speedY, setSpeedY] = useState(0);
  const [plats, setPlats] = useState([]);
  const [score, setScore] = useState(0);
  const [lvl, setLvl] = useState(1);
  const [dead, setDead] = useState(false);

  useEffect(() => {
    Accelerometer.setUpdateInterval(50);
    const sub = Accelerometer.addListener(({ x: tilt }) => {
      if (dead) return;
      const dx = tilt * -10;
      setX(prev => Math.max(0, Math.min(W - BALL, prev + dx)));
    });
    return () => sub.remove();
  }, [dead]);

  useEffect(() => {
    const loop = setInterval(() => {
      if (dead) return;

      let newSpeedY = speedY + GRAV;
      let newY = y + newSpeedY;

      const platSpeed = 2 + lvl * 0.5;

      let updated = plats
        .map(p => ({ ...p, y: p.y + platSpeed }))
        .filter(p => p.y < H);

      if (updated.length === 0 || Math.min(...updated.map(p => p.y)) > 140) {
        let px;
        let attempts = 0;

        do {
          px = Math.random() * (W - PLAT_W);
          attempts++;
        } while (
          updated.some(p => Math.abs(p.x - px) < PLAT_W + 20) &&
          attempts < 20
        );

        const bombRate = Math.min(0.65, 0.25 + lvl * 0.07);
        const isBomb = Math.random() < bombRate;

        updated.push({
          id: Date.now() + Math.random(),
          x: px,
          y: -PLAT_H,
          bomb: isBomb
        });
      }

      updated.forEach(p => {
        const hit =
          newY + BALL >= p.y &&
          newY + BALL <= p.y + PLAT_H &&
          x + BALL > p.x &&
          x < p.x + PLAT_W &&
          newSpeedY > 0;

        if (hit) {
          if (p.bomb) {
            setDead(true);
          } else {
            newSpeedY = -20;
            setScore(prev => prev + 1);
          }
        }
      });

      setLvl(Math.floor(score / 20) + 1);
      setY(newY);
      setSpeedY(newSpeedY);
      setPlats(updated);

      if (newY > H) setDead(true);
    }, 30);

    return () => clearInterval(loop);
  }, [y, speedY, x, plats, score, lvl, dead]);

  const tap = () => {
    if (dead) {
      reset();
      return;
    }
    setSpeedY(-25);
  };

  const reset = () => {
    setX(W / 2 - BALL / 2);
    setY(H - BALL - 100);
    setSpeedY(0);
    setPlats([]);
    setScore(0);
    setLvl(1);
    setDead(false);
  };

  return (
    <TouchableWithoutFeedback onPress={tap}>
      <View style={styles.screen}>
        <Text style={styles.scoreText}>Score: {score} | Level: {lvl}</Text>

        {plats.map(p => (
          <View
            key={p.id}
            style={[
              styles.plat,
              { left: p.x, top: p.y, backgroundColor: p.bomb ? "#ff4b4b" : "#4cc9f0" }
            ]}
          />
        ))}

        <View style={[styles.ball, { left: x, top: y }]} />

        {!dead && <Text style={styles.hint}>Tilt to move — Tap to boost</Text>}

        {dead && (
          <View style={styles.overlay}>
            <Text style={styles.overTxt}>Game Over</Text>
            <Text style={styles.final}>Score: {score}</Text>
            <Text style={styles.restart}>Tap to Restart</Text>
          </View>
        )}
      </View>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#0b1220" },
  ball: {
    position: "absolute",
    width: BALL,
    height: BALL,
    borderRadius: BALL / 2,
    backgroundColor: "#ff6b6b"
  },
  plat: {
    position: "absolute",
    width: PLAT_W,
    height: PLAT_H,
    borderRadius: 5
  },
  scoreText: {
    position: "absolute",
    top: 40,
    left: 20,
    color: "#fff",
    fontSize: 18,
    fontWeight: "700"
  },
  hint: {
    position: "absolute",
    bottom: 60,
    width: "100%",
    textAlign: "center",
    color: "#ccc",
    fontSize: 14
  },
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    width: W,
    height: H,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.6)"
  },
  overTxt: { color: "#ff6b6b", fontSize: 32, fontWeight: "900" },
  final: { color: "#fff", fontSize: 20, marginTop: 10 },
  restart: { color: "#4cc9f0", fontSize: 18, marginTop: 15 }
});
