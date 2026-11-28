import { useEffect, useState } from "react";
import { useParams, useSearchParams, Link } from "react-router-dom";
import FilterStyle from "../css/filter.module.css";
import userApi from "../api/userApi";
import CategoryTree from "./CategoryTree";
import PriceRange from "./PriceRange";

export default function FilterSidebar() {
    const [ searchParams, setSearchParams ] = useSearchParams();
    const {slug} = useParams();
    const selectedSlug = searchParams.get("sc") || slug;
    const [filterableAttributes, setFilterableAttributes] = useState([]);
    const [sidebarCategories, setSidebarCategories] = useState([]);
    const [categoryTree, setCategoryTree] = useState(null);
    const [expandedCategory, setExpandedCategory] = useState(slug);
    
    const handleAttributeChange = (filterKey, value, checked) => {
        const updatedParams = new URLSearchParams(searchParams);
        const selectedValues = updatedParams.get(filterKey) ? updatedParams.get(filterKey).split(",") : [];
        
        let newValues;
        if(checked) {
            const exists = selectedValues.some(
                item => item.toLowerCase() === value.toLowerCase()
            );
            newValues = exists ? selectedValues : [...selectedValues, value];
        } else {
            newValues = selectedValues.filter( item => item.toLowerCase() !== value.toLowerCase());
        }
        newValues.length > 0 ? updatedParams.set(filterKey, newValues.join(",")) : updatedParams.delete(filterKey);
        setSearchParams(updatedParams);
    }
    const handlePriceChange = ({ min, max }) => {
        const updatedParams = new URLSearchParams(searchParams);
        updatedParams.set("minPrice", min);
        updatedParams.set("maxPrice", max);
        setSearchParams(updatedParams);
    };

    useEffect(() => {
        const fetchSidebarCategories = async () => {
            try {
                const response = await userApi.get("/categories/sidebar-categories");
                setSidebarCategories(response.data.data || []);
            } catch (error) {
                console.error("Error fetching sidebar categories:", error);
                setSidebarCategories([]);
            }
        };
        fetchSidebarCategories();
    }, []);

    useEffect(() => {
        const fetchCategoryFilters = async () => {
            try {
                const response = await userApi.get(`/categories/filter-attributes/${slug}`);
                const categoryData = response.data.data;
                setFilterableAttributes( (categoryData?.attributeIds || []).filter(Boolean));
            } catch (error) {
                console.error("Error fetching category filters:", error);
                setFilterableAttributes([]);
            }
        };

        if (slug) {
            fetchCategoryFilters();
        }
    }, [slug]);

    useEffect(() => {
        const fetchChildCategories = async () => {
            try {
                const response = await userApi.get(
                    `/categories/sub-categories/${slug}`
                );

                setCategoryTree(response.data.data || null);

            } catch (error) {
                console.error("Error fetching categories:", error);
                setCategoryTree(null);
            }
        };

        if (slug) {
            fetchChildCategories();
        }
    }, [slug]);
    
    useEffect(() => {
        setExpandedCategory(slug);
    }, [slug]);

    return (
        <div className={FilterStyle.filterContainer}>
            <div className={FilterStyle.filterWrapper}>
                <section className={FilterStyle.filterGroup}>
                    {/* Sidebar Categories */}
                    <div className={FilterStyle.filterBy}>
                        <div className={FilterStyle.filterHeading}>
                            Shop for
                        </div>

                        <div className={FilterStyle.verticalMenus}>
                            <div className={FilterStyle.menu}>
                            {/* Main Categories */}
                            {sidebarCategories.map((category) => {
                                const isActive = slug === category.slug;
                                const isExpanded = expandedCategory === category.slug;
                                return (
                                    <div className={FilterStyle.menuLink} key={category._id}>
                                        <div className={FilterStyle.categoryHeader}>
                                            <Link to={`/products/${category.slug}`} className={isActive ? FilterStyle.active : ""}>
                                                <div className={FilterStyle.CategoryTitle}>
                                                    {category.name}
                                                </div>
                                            </Link>
                                            {isActive && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setExpandedCategory(
                                                            isExpanded ? null : category.slug
                                                        )
                                                    }
                                                >
                                                { categoryTree?.children?.length > 0 ? (isExpanded ? "−" : "+") : "" }
                                                </button>
                                            )}

                                        </div>

                                        {isActive && isExpanded && (
                                            <CategoryTree
                                                categories={categoryTree?.children || []}
                                                currentSlug={selectedSlug}
                                                rootSlug={slug}
                                            />
                                        )}
                                    </div>
                                );
                            })}    
                            </div>
                        </div>
                    </div>
                    
                    {/* Selected Category Attributes */}
                    {filterableAttributes.map((attr) => (
                        <div className={FilterStyle.filterBy} key={attr._id} >
                            <div className={FilterStyle.filterHeading}>
                                {attr.name}
                            </div>

                            <div className={FilterStyle.verticalMenus}>
                                {(attr.values || []).map((val, index) => {
                                    const value = typeof val === "object" ? val.value : val;
                                    const selectedValues = searchParams.get(attr.slug)?.split(",") || [];
                                    
                                    return ( 
                                        <label className={`${FilterStyle.menu} ${FilterStyle.menuFilters}`} key={`${attr._id}-${index}`}>                             
                                            <input
                                                type="checkbox"
                                                checked={
                                                    selectedValues.some(
                                                        item => item.toLowerCase() === value.toLowerCase()
                                                    )
                                                }
                                                onChange={(e) =>
                                                    handleAttributeChange(attr.slug, value, e.target.checked)
                                                }
                                            />
                                            <span>{value}</span>
                                        </label>
                                    )
                                })}
                            </div>
                        </div>
                    ))}

                    {/* Common filter  */}
                    <div className={FilterStyle.filterBy} >
                        <div className={FilterStyle.filterHeading}>
                            Price
                        </div>
                        <PriceRange
                            min={0}
                            max={10000}
                            onChange={handlePriceChange}
                        />
                    </div>
                </section>
            </div>
        </div>
    );
}
