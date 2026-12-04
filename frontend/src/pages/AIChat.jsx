import { useState, useRef, useEffect } from "react";

import {
    Bot,
    User,
    Send,
    Sparkles,
    CheckCircle,
    LoaderCircle
} from "lucide-react";

import api from "../services/api";

const suggestedQuestions = [
    "Show total business revenue",
    "Show customer segmentation",
    "Which customers are at high risk of churn?",
    "Predict future sales",
    "Detect unusual transactions",
    "Generate complete report"
];

export default function AIChat() {

    const [question, setQuestion] = useState("");

    const [messages, setMessages] = useState([
        {
            role: "assistant",
            content: "Hello! I am BizIntel AI. Ask me about your business, customers, sales forecasting or anomalies."
        }
    ]);

    const [loading, setLoading] = useState(false);

    const bottomRef = useRef(null);
    const busyRef = useRef(false);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({
            behavior: "smooth"
        });
    }, [messages, loading]);

    const sendMessage = async (text) => {

        const userQuestion = text.trim();

        if (!userQuestion || busyRef.current) return;

        busyRef.current = true;

        setMessages(previous => [
            ...previous,
            {
                role: "user",
                content: userQuestion
            }
        ]);

        setQuestion("");
        setLoading(true);

        try {

            const response = await api.post(
                "/agent/chat",
                {
                    question: userQuestion
                },
                {
                    timeout: 160000
                }
            );

            setMessages(previous => [
                ...previous,
                {
                    role: "assistant",
                    content: response.data.answer,
                    agents: response.data.agents_used,
                    verified: response.data.verified
                }
            ]);

        } catch (error) {

            setMessages(previous => [
                ...previous,
                {
                    role: "assistant",
                    content:
                        error.response?.data?.message ||
                        "AI service unavailable. Please try again."
                }
            ]);

        } finally {
            busyRef.current = false;
            setLoading(false);
        }
    };

    const handleSubmit = (event) => {

        event.preventDefault();

        sendMessage(question);
    };

    return (

        <div>

            <div className="flex items-center gap-4 mb-6">

                <div className="bg-indigo-600 p-4 rounded-2xl text-white">
                    <Bot size={30} />
                </div>

                <div>
                    <h1 className="text-3xl font-bold">
                        BizIntel AI Assistant
                    </h1>

                    <p className="text-slate-500">
                        Powered by LangGraph, ML and DL
                    </p>
                </div>

            </div>

            {/* Suggested Questions */}

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 mb-6">

                {suggestedQuestions.map(item => (

                    <button
                        key={item}
                        disabled={loading}
                        onClick={() => sendMessage(item)}
                        className="bg-white border rounded-xl p-4 text-left hover:bg-indigo-50 disabled:opacity-50"
                    >

                        <Sparkles
                            size={18}
                            className="text-indigo-600 mb-2"
                        />

                        {item}

                    </button>
                ))}

            </div>

            {/* Chat Window */}

            <div className="bg-white border rounded-2xl shadow-sm overflow-hidden">

                <div className="h-[480px] overflow-y-auto p-6 space-y-6">

                    {messages.map((message, index) => (

                        <div
                            key={index}
                            className={`flex gap-3 ${
                                message.role === "user"
                                ? "justify-end"
                                : "justify-start"
                            }`}
                        >

                            {message.role === "assistant" && (

                                <div className="bg-indigo-100 text-indigo-600 rounded-full p-3 h-fit">
                                    <Bot size={20} />
                                </div>

                            )}

                            <div
                                className={`max-w-[85%] rounded-2xl p-4 ${
                                    message.role === "user"
                                    ? "bg-indigo-600 text-white"
                                    : "bg-slate-100"
                                }`}
                            >

                                <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
                                    {message.content}
                                </p>

                                {message.agents && (

                                    <div className="mt-4 border-t pt-3">

                                        <p className="text-xs font-semibold mb-2">
                                            Agents Executed
                                        </p>

                                        <div className="flex flex-wrap gap-2">

                                            {message.agents.map(agent => (

                                                <span
                                                    key={agent}
                                                    className="bg-white text-indigo-700 px-2 py-1 rounded-md text-xs"
                                                >
                                                    {agent}
                                                </span>

                                            ))}

                                        </div>

                                    </div>

                                )}

                                {message.verified === true && (

                                    <div className="flex items-center gap-1 text-green-700 text-xs mt-3">

                                        <CheckCircle size={14} />

                                        Evidence check passed

                                    </div>

                                )}

                                {message.verified === false && (

                                    <p className="text-amber-700 text-xs mt-3">
                                        Some required evidence is unavailable.
                                    </p>

                                )}

                            </div>

                            {message.role === "user" && (

                                <div className="bg-slate-200 rounded-full p-3 h-fit">
                                    <User size={20} />
                                </div>

                            )}

                        </div>

                    ))}

                    {loading && (

                        <div className="flex items-center gap-3 text-slate-500">

                            <LoaderCircle
                                size={22}
                                className="animate-spin"
                            />

                            AI agents are processing...

                        </div>

                    )}

                    <div ref={bottomRef} />

                </div>

                {/* Input */}

                <form
                    onSubmit={handleSubmit}
                    className="border-t p-4 flex gap-3"
                >

                    <input
                        type="text"
                        value={question}
                        onChange={event =>
                            setQuestion(event.target.value)
                        }
                        maxLength={1000}
                        placeholder="Ask about your business..."
                        className="flex-1 min-w-0 border rounded-xl px-4 py-3 outline-none focus:border-indigo-500"
                    />

                    <button
                        type="submit"
                        disabled={loading || !question.trim()}
                        className="bg-indigo-600 text-white px-5 py-3 rounded-xl disabled:opacity-50"
                    >

                        <Send size={20} />

                    </button>

                </form>

            </div>

            <p className="text-xs text-slate-500 mt-4">
                Business statistics use your uploaded data.
                ML and DL reports use the historical demo dataset.
            </p>

        </div>
    );
}