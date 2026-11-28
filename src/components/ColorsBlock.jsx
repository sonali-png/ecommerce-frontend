
import { useEffect, useState } from "react";
import { colors } from "../utils/colorHelper";
import ColorStyle from "../css/color.module.css";

export default function ColorsBlock({
    productColors = [],
    selectedColor,
    onColorChange
}) {
    const [colorList, setColorList] = useState([]);

    useEffect(() => {
        const fetchColors = async () => {
            try {
                const data = await colors();
                setColorList(data);
            } catch (error) {
                console.log("Error fetching colors:", error);
            }
        };

        fetchColors();
    }, []);

    return (
        <div className={ColorStyle.colorsContainer}>
            <div className={ColorStyle.colorsWrapper}>
                {colorList.map((item) => {
                    const color = item.color?.toLowerCase();

                    if (!productColors.includes(color)) return null;

                    const isSelected =
                        selectedColor?.toLowerCase() === color;

                    return (
                        <button
                            type="button"
                            className={`${ColorStyle.colorBlock} ${
                                isSelected ? ColorStyle.selectedColor : ""
                            }`}
                            key={item._id}
                            onClick={() => onColorChange?.(color)}
                            title={item.color}
                        >
                            <span
                                className={ColorStyle.colorBox}
                                style={{ backgroundColor: item.hex }}
                            />
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
