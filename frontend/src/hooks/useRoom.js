"use client";
import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { API_URL, getToken } from "@/lib/api";
export function useRoom(code) {
    const [socket, setSocket] = useState(null);
    const [connected, setConnected] = useState(false);
    const [joined, setJoined] = useState(false);
    const [count, setCount] = useState(0);
    const [interim, setInterim] = useState("");
    const [segments, setSegments] = useState([]);
    const [room, setRoom] = useState(null);
    const [error, setError] = useState("");
    // Track segment IDs so reconnects don't duplicate messages.
    const seen = useRef(new Set());
    useEffect(() => {
        const token = getToken();
        if (!code || !token) {
            setError("Please log in before joining a classroom.");
            return;
        }
        // Connect to the backend using the user's login token.
        const s = io(API_URL, {
            auth: { token },
            reconnection: true,
            reconnectionAttempts: 8,
            reconnectionDelay: 1000,
            timeout: 10000,
        });
        setSocket(s);
        // Add a new speech or sign segment only once.
        const addSegment = (segment) => {
            if (seen.current.has(segment.id))
                return;
            seen.current.add(segment.id);
            setSegments((previous) => [...previous, segment].slice(-500));
        };
        // A socket connection alone doesn't mean the room was joined.
        s.on("connect", () => {
            setConnected(true);
            setJoined(false);
            setError("");
            s.timeout(5000).emit("room:join", code.toUpperCase(), (timeoutError, response) => {
                if (timeoutError) {
                    setError("Classroom connection timed out. Please retry.");
                    setJoined(false);
                    return;
                }
                if (!response?.ok) {
                    setError(response?.error || "Unable to join this classroom.");
                    setJoined(false);
                    return;
                }
                if (response.room) {
                    setRoom(response.room);
                }
                setJoined(true);
                setError("");
                console.log("Joined classroom:", code);
            });
        });
        // Show the disconnected state if the server connection drops.
        s.on("disconnect", () => {
            setConnected(false);
            setJoined(false);
        });
        s.on("connect_error", (connectionError) => {
            setConnected(false);
            setJoined(false);
            setError(connectionError.message);
        });
        // Update the number of connected students.
        s.on("room:count", (studentCount) => {
            setCount(studentCount);
        });
        // Restore saved messages when joining or reconnecting.
        s.on("room:history", (history) => {
            setSegments(history);
            seen.current = new Set(history.map((segment) => segment.id));
        });
        // Receive temporary live captions.
        s.on("caption:interim", (data) => {
            setInterim(data.text);
        });
        // Receive finalized captions from the teacher.
        s.on("caption:final", (segment) => {
            addSegment(segment);
            setInterim("");
        });
        // Receive detected signs from students.
        s.on("sign:detected", (segment) => {
            addSegment(segment);
            console.log("Sign received:", segment.text);
        });
        // Update the classroom when the teacher ends the session.
        s.on("room:ended", () => {
            setRoom((previous) => previous
                ? { ...previous, status: "ended" }
                : previous);
            setInterim("");
        });
        // Close the socket when leaving this classroom.
        return () => {
            s.disconnect();
            seen.current.clear();
        };
    }, [code]);
    return {
        socket,
        connected,
        joined,
        count,
        interim,
        segments,
        room,
        error,
    };
}
