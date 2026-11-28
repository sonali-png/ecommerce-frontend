
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faChevronRight,
    faChevronDown
} from "@fortawesome/free-solid-svg-icons";

import FilterStyle from "../css/filter.module.css";

export default function CategoryTree({
    categories = [],
    currentSlug,
    rootSlug
}) {
    const [expandedCategories, setExpandedCategories] = useState([]);
    
    const toggleCategory = (id) => {
        setExpandedCategories(prev =>
            prev.includes(id)
                ? prev.filter(item => item !== id)
                : [...prev, id]
        );
    };

    const findExpandedPath = (categories, targetSlug) => {
        for (const item of categories) {
            if (item.slug === targetSlug) {
                return [];
            }
            if (item.children?.length > 0) {
                const childPath = findExpandedPath(
                    item.children,
                    targetSlug
                );
                if (childPath !== null) {
                    return [item._id, ...childPath];
                }
            }
        }
        return null;
    };

    useEffect(() => {
        const expandedPath = findExpandedPath(
            categories,
            currentSlug
        );

        if (expandedPath !== null) {
            setExpandedCategories(expandedPath);
        }
    }, [categories, currentSlug]);
    
    return (
        <div className={FilterStyle.subCategoryLevel}>
            {categories.map(item => {
                const hasChildren = item.children?.length > 0;

                const isExpanded = expandedCategories.includes(item._id);

                return (
                    <div key={item._id} className={FilterStyle.subCategoryItem} >
                        <div className={FilterStyle.categoryRow}>
                            {hasChildren && (
                                <button
                                    type="button"
                                    className={FilterStyle.expandButton}
                                    onClick={() => toggleCategory(item._id)}
                                >
                                    <FontAwesomeIcon icon={ isExpanded ? faChevronDown : faChevronRight  } />
                                </button>
                            )}
                            <Link
                                to={`/products/${rootSlug}?sc=${item.slug}`}
                                className={
                                    currentSlug === item.slug
                                        ? FilterStyle.activeSub
                                        : ""
                                }
                            >
                                {item.name}
                            </Link>
                        </div>

                        {/* Show children only after clicking arrow */}
                        {hasChildren && isExpanded && (
                            <CategoryTree
                                categories={item.children}
                                currentSlug={currentSlug}
                                rootSlug={rootSlug}
                            />
                        )}

                    </div>
                );
            })}
        </div>
    );
}