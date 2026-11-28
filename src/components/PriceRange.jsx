
import { useState } from "react";
import PriceRangeStyles from "../css/PriceRange.module.css";

export default function PriceRange({
    min = 0,
    max = 10000,
    onChange
}) {
    const [minPrice, setMinPrice] = useState(min);
    const [maxPrice, setMaxPrice] = useState(max);

    const handleMinChange = (e) => {
        const value = Math.min(Number(e.target.value), maxPrice - 100);
        setMinPrice(value);
        onChange?.({ min: value, max: maxPrice });
    };

    const handleMaxChange = (e) => {
        const value = Math.max(Number(e.target.value), minPrice + 100);
        setMaxPrice(value);
        onChange?.({ min: minPrice, max: value });
    };

    const left = ((minPrice - min) / (max - min)) * 100;
    const right = ((maxPrice - min) / (max - min)) * 100;

    return (
        <div className={PriceRangeStyles.priceRange}>
            <div className={PriceRangeStyles.priceLabels}>
                <span>₹{minPrice}</span>
                <span>₹{maxPrice}</span>
            </div>

            <div className={PriceRangeStyles.sliderContainer}>
                <div className={PriceRangeStyles.sliderTrack}></div>
                <div className={PriceRangeStyles.sliderActive} style={{ left: `${left}%`, width: `${right - left}%`}}></div>
                <input
                    type="range"
                    min={min}
                    max={max}
                    step="100"
                    value={minPrice}
                    onChange={handleMinChange}
                    className={PriceRangeStyles.rangeInput}
                />

                <input
                    type="range"
                    min={min}
                    max={max}
                    step="100"
                    value={maxPrice}
                    onChange={handleMaxChange}
                    className={PriceRangeStyles.rangeInput}
                />
            </div>
        </div>
    );
}
