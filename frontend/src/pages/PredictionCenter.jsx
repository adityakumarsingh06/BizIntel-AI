import { useState } from "react";

import {
    Brain,
    Users,
    TrendingDown,
    ShieldAlert,
    Sparkles,
    LoaderCircle
} from "lucide-react";

import api from "../services/api";


const predictionTypes = [

    {
        id: "segmentation",
        title: "Customer Segmentation",
        icon: Users,
        model: "K-Means Clustering"
    },

    {
        id: "churn",
        title: "Customer Churn",
        icon: TrendingDown,
        model: "Random Forest"
    },

    {
        id: "anomaly",
        title: "Anomaly Detection",
        icon: ShieldAlert,
        model: "Autoencoder"
    }

];


const initialValues = {

    recency: "30",
    frequency: "10",
    monetary: "500",
    tenure: "365",

    quantity: "10",
    unit_price: "5",
    hour: "14",
    day_of_week: "2"

};


export default function PredictionCenter() {

    const [activeType, setActiveType] =
        useState("segmentation");

    const [values, setValues] =
        useState(initialValues);

    const [result, setResult] =
        useState(null);

    const [loading, setLoading] =
        useState(false);

    const [error, setError] =
        useState("");


    const changeType = (type) => {

        setActiveType(type);
        setResult(null);
        setError("");

    };


    const handleChange = (event) => {

        const { name, value } = event.target;

        setValues(previous => ({
            ...previous,
            [name]: value
        }));

        setResult(null);
        setError("");

    };


    const handlePredict = async (event) => {

        event.preventDefault();

        if (loading) return;

        setLoading(true);
        setResult(null);
        setError("");

        try {

            let payload = {};

            if (
                activeType === "segmentation" ||
                activeType === "churn"
            ) {

                payload = {

                    recency: Number(values.recency),

                    frequency: Number(values.frequency),

                    monetary: Number(values.monetary)

                };

            }


            if (activeType === "churn") {

                payload.tenure =
                    Number(values.tenure);

                if (payload.tenure < payload.recency) {

                    setError(
                        "Tenure must be greater than or equal to recency."
                    );

                    return;

                }

            }


            if (activeType === "anomaly") {

                payload = {

                    quantity: Number(values.quantity),

                    unit_price: Number(values.unit_price),

                    hour: Number(values.hour),

                    day_of_week: Number(values.day_of_week)

                };

            }


            const response = await api.post(

                `/ai/predict/${activeType}`,

                payload,

                {
                    timeout: 40000
                }

            );


            setResult(response.data);

        } catch (error) {

            const detail =
                error.response?.data?.detail;

            if (Array.isArray(detail)) {

                setError(
                    detail.map(item => item.msg).join(", ")
                );

            } else {

                setError(

                    error.response?.data?.message ||

                    (
                        typeof detail === "string"
                            ? detail
                            : "Prediction failed. Check AI service."
                    )

                );

            }

        } finally {

            setLoading(false);

        }

    };


    const renderInput = (
        name,
        label,
        min,
        step = 1,
        max
    ) => (

        <div>

            <label
                htmlFor={name}
                className="block text-sm font-medium mb-2"
            >

                {label}

            </label>

            <input

                id={name}

                type="number"

                name={name}

                value={values[name]}

                onChange={handleChange}

                min={min}

                max={max}

                step={step}

                required

                disabled={loading}

                className="w-full border border-slate-300 rounded-xl px-4 py-3 outline-none focus:border-indigo-500"

            />

        </div>

    );


    const riskScore = result
        ? Number(
            result.risk_percentage ??
            Number(result.churn_probability) * 100
        )
        : 0;


    return (

        <div className="space-y-6">


            {/* Header */}

            <div className="flex items-center gap-4">

                <div className="bg-indigo-600 text-white rounded-2xl p-4">

                    <Brain size={32} />

                </div>

                <div>

                    <h1 className="text-3xl font-bold">
                        AI Prediction Center
                    </h1>

                    <p className="text-slate-500 mt-1">
                        Real-time Machine Learning and Deep Learning predictions
                    </p>

                </div>

            </div>


            {/* Prediction Selection */}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

                {predictionTypes.map(item => (

                    <button

                        key={item.id}

                        disabled={loading}

                        onClick={() => changeType(item.id)}

                        className={`p-5 rounded-2xl border text-left transition ${
                            activeType === item.id
                            ? "bg-indigo-50 border-indigo-600"
                            : "bg-white border-slate-200 hover:border-indigo-400"
                        }`}

                    >

                        <item.icon
                            size={28}
                            className="text-indigo-600 mb-3"
                        />

                        <h2 className="font-bold">

                            {item.title}

                        </h2>

                        <p className="text-sm text-slate-500 mt-1">

                            {item.model}

                        </p>

                    </button>

                ))}

            </div>


            {/* Prediction Form */}

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

                <div className="bg-white border rounded-2xl p-6 shadow-sm">

                    <h2 className="text-xl font-bold mb-6">

                        Enter Prediction Details

                    </h2>


                    <form onSubmit={handlePredict}>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">


                            {(activeType === "segmentation" ||
                              activeType === "churn") && (

                                <>

                                    {renderInput(
                                        "recency",
                                        "Recency (Days)",
                                        0
                                    )}

                                    {renderInput(
                                        "frequency",
                                        "Frequency (Orders)",
                                        1
                                    )}

                                    {renderInput(
                                        "monetary",
                                        "Monetary Value (£)",
                                        0,
                                        0.01
                                    )}

                                </>

                            )}


                            {activeType === "churn" && (

                                renderInput(
                                    "tenure",
                                    "Customer Tenure (Days)",
                                    0
                                )

                            )}


                            {activeType === "anomaly" && (

                                <>

                                    {renderInput(
                                        "quantity",
                                        "Transaction Quantity",
                                        1
                                    )}

                                    {renderInput(
                                        "unit_price",
                                        "Unit Price (£)",
                                        0.01,
                                        0.01
                                    )}

                                    {renderInput(
                                        "hour",
                                        "Transaction Hour (0–23)",
                                        0,
                                        1,
                                        23
                                    )}

                                    <div>

                                        <label
                                            htmlFor="day_of_week"
                                            className="block text-sm font-medium mb-2"
                                        >
                                            Day of Week
                                        </label>

                                        <select

                                            id="day_of_week"

                                            name="day_of_week"

                                            value={values.day_of_week}

                                            onChange={handleChange}

                                            disabled={loading}

                                            className="w-full border rounded-xl px-4 py-3"

                                        >

                                            {[
                                                "Monday",
                                                "Tuesday",
                                                "Wednesday",
                                                "Thursday",
                                                "Friday",
                                                "Saturday",
                                                "Sunday"

                                            ].map((day, index) => (

                                                <option
                                                    key={day}
                                                    value={index}
                                                >

                                                    {day}

                                                </option>

                                            ))}

                                        </select>

                                    </div>

                                </>

                            )}

                        </div>


                        {error && (

                            <p className="text-sm text-red-600 mt-4">

                                {error}

                            </p>

                        )}


                        <button

                            type="submit"

                            disabled={loading}

                            className="w-full mt-6 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl px-5 py-3 flex justify-center items-center gap-2 disabled:opacity-50"

                        >

                            {loading ? (

                                <>

                                    <LoaderCircle
                                        size={20}
                                        className="animate-spin"
                                    />

                                    Predicting...

                                </>

                            ) : (

                                <>

                                    <Sparkles size={20} />

                                    Run Prediction

                                </>

                            )}

                        </button>

                    </form>

                </div>


                {/* Result Container */}

                <div className="bg-white border rounded-2xl p-6 shadow-sm">

                    <h2 className="text-xl font-bold mb-6">

                        Prediction Result

                    </h2>


                    {!result && (

                        <div className="text-center py-12 text-slate-400">

                            <Brain
                                size={48}
                                className="mx-auto mb-4"
                            />

                            <p>

                                Enter the details and run a prediction.

                            </p>

                        </div>

                    )}


                    {/* Segmentation Result */}

                    {result && activeType === "segmentation" && (

                        <div className="space-y-4">

                            <div className="bg-indigo-50 rounded-xl p-6">

                                <p className="text-slate-500 text-sm">

                                    Predicted Segment

                                </p>

                                <h3 className="text-3xl font-bold text-indigo-700 mt-2">

                                    {result.segment}

                                </h3>

                            </div>

                            <p>

                                Cluster Number: {result.cluster}

                            </p>

                            <p className="text-sm text-slate-500">

                                Model: K-Means Clustering

                            </p>

                        </div>

                    )}


                    {/* Churn Result */}

                    {result && activeType === "churn" && (

                        <div className="space-y-4">

                            <div className="bg-slate-50 p-6 rounded-xl">

                                <p className="text-sm text-slate-500">

                                    Churn Risk Score

                                </p>

                                <h3 className={`text-4xl font-bold mt-2 ${
                                    riskScore >= 70
                                    ? "text-red-600"
                                    : riskScore >= 40
                                    ? "text-orange-600"
                                    : "text-green-600"
                                }`}>

                                    {riskScore.toFixed(2)}%

                                </h3>


                                <div className="w-full bg-slate-200 rounded-full h-3 mt-4">

                                    <div

                                        className={`h-3 rounded-full ${
                                            riskScore >= 70
                                            ? "bg-red-500"
                                            : riskScore >= 40
                                            ? "bg-orange-500"
                                            : "bg-green-500"
                                        }`}

                                        style={{
                                            width: `${Math.min(
                                                Math.max(riskScore, 0),
                                                100
                                            )}%`
                                        }}

                                    />

                                </div>

                                <p className="font-semibold mt-4">

                                    {result.risk_level}

                                </p>

                            </div>

                            <p className="text-sm text-slate-500">

                                Prediction Window: {
                                    result.prediction_window_days
                                } days

                            </p>

                            <p className="text-xs text-slate-500">

                                This is a model risk score,
                                not a guaranteed probability
                                of customer churn.

                            </p>

                        </div>

                    )}


                    {/* Anomaly Result */}

                    {result && activeType === "anomaly" && (

                        <div className="space-y-4">

                            <div className={`rounded-xl p-6 ${
                                result.is_anomaly
                                ? "bg-red-50"
                                : "bg-green-50"
                            }`}>

                                <h3 className={`text-2xl font-bold ${
                                    result.is_anomaly
                                    ? "text-red-600"
                                    : "text-green-600"
                                }`}>

                                    {result.is_anomaly
                                        ? "Unusual Transaction"
                                        : "Normal Transaction"}

                                </h3>

                            </div>


                            <div className="flex justify-between border-b py-3">

                                <span>Total Amount</span>

                                <strong>

                                    £{Number(
                                        result.total_amount
                                    ).toFixed(2)}

                                </strong>

                            </div>


                            <div className="flex justify-between border-b py-3">

                                <span>Reconstruction Error</span>

                                <strong>

                                    {Number(
                                        result.reconstruction_error
                                    ).toFixed(6)}

                                </strong>

                            </div>


                            <div className="flex justify-between border-b py-3">

                                <span>Model Threshold</span>

                                <strong>

                                    {Number(
                                        result.threshold
                                    ).toFixed(6)}

                                </strong>

                            </div>


                            <p className="text-xs text-slate-500">

                                Unusual transactions require
                                further investigation.
                                They are not confirmed fraud.

                            </p>

                        </div>

                    )}

                </div>

            </div>


            <p className="text-xs text-slate-500">

                Predictions use pretrained historical retail
                models and your manually entered values.
                Accuracy on new business data is not guaranteed.

            </p>

        </div>

    );

}