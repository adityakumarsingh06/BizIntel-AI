import { useState } from "react";
import { UploadCloud } from "lucide-react";
import api from "../services/api";

export default function Upload() {

    const [file, setFile] = useState(null);
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);
    const [error, setError] = useState("");

    const handleUpload = async () => {

        setError("");
        setResult(null);

        if (!file) {
            setError("Please select a CSV file");
            return;
        }

        const formData = new FormData();
        formData.append("file", file);

        setLoading(true);

        try {
            const response = await api.post(
                "/upload/csv",
                formData,
                { timeout: 120000 }
            );

            setResult(response.data);

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Upload failed"
            );

        } finally {
            setLoading(false);
        }
    };

    return (
        <div>

            <h1 className="text-3xl font-bold">
                Upload Dataset
            </h1>

            <p className="text-slate-500 mt-2 mb-8">
                Upload business data for AI analysis
            </p>

            <div className="bg-white rounded-xl p-8 shadow-sm max-w-3xl">

                <div className="border-2 border-dashed border-indigo-300 rounded-xl p-10 text-center">

                    <UploadCloud
                        size={60}
                        className="mx-auto text-indigo-600 mb-4"
                    />

                    <h2 className="text-xl font-semibold">
                        Select CSV File
                    </h2>

                    <p className="text-slate-500 mt-2">
                        Maximum file size: 10 MB
                    </p>

                    <p className="text-slate-500 mt-2">
                        New upload replaces your previous dataset.
                    </p>

                    <input
                        type="file"
                        accept=".csv"
                        disabled={loading}
                        onChange={(e) => {
                            setFile(e.target.files[0] || null);
                            setResult(null);
                            setError("");
                        }}
                        className="mt-6 max-w-full"
                    />

                </div>

                <button
                    onClick={handleUpload}
                    disabled={loading || !file}
                    className="w-full bg-indigo-600 text-white py-3 rounded-lg mt-6 disabled:opacity-50"
                >
                    {loading
                        ? "Uploading..."
                        : "Upload Dataset"}
                </button>

                {error && (
                    <div className="bg-red-50 text-red-600 p-4 rounded-lg mt-5">
                        {error}
                    </div>
                )}

                {result && (
                    <div className="bg-green-50 text-green-700 p-5 rounded-lg mt-5">

                        <h2 className="font-bold">
                            Upload Successful
                        </h2>

                        <p>
                            Inserted records: {result.inserted}
                        </p>

                        <p>
                            Skipped records: {result.skipped}
                        </p>

                    </div>
                )}

            </div>

        </div>
    );
}