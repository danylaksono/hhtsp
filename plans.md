# Improvements for Publication: HHTSP Algorithm

This document outlines the strategic roadmap for elevating the **Hexagonal Hierarchical Travelling Salesman (HHTSP)** algorithm from a functional prototype to a peer-reviewed research contribution.

---

## 1. Core Research Novelty
To achieve publication quality, the paper must articulate a clear "Research Gap." 

*   **The Problem:** Traditional spatial decomposition (Quadtrees, k-d trees) introduces directional bias and irregular cluster shapes.
*   **The HHTSP Solution:** Leveraging **H3 Hexagonal Hierarchy** provides uniform adjacency and standardized multi-resolution cells, which naturally approximates circular neighborhoods better than square grids.
*   **Novelty Angle:** "Standardized Spatial Indexing for Hierarchical Combinatorial Optimization."

---

## 2. Technical Improvements (The "Math" Gap)
The current demo uses centroid-to-centroid routing. For publication, the following algorithmic refinements are required:

### A. Boundary-Aware Stitching (Entry/Exit Optimization)
Instead of connecting cell centroids, the algorithm should optimize the **Entry** and **Exit** points for each cell.
*   **Proposed Logic:** For consecutive cells $A$ and $B$ in the macro-tour, find $a \in \text{Points}(A)$ and $b \in \text{Points}(B)$ that minimize $\text{dist}(a, b) + \text{cost}(\text{LocalTour}(A) \text{ modified to end at } a)$.
*   **Impact:** Significantly reduces "stitching tension" and total tour length.

### B. Handling H3 Pentagons
H3 is an icosahedral projection, meaning there are 12 pentagons globally.
*   **Task:** Address the edge cases where a 5-neighbor cell affects the adjacency-restricted local optimization (Step 6).
*   **Value:** Demonstrates mathematical rigor and awareness of global-scale GIS constraints.

### C. Multi-Objective "Routing Pressure"
Incorporate weights beyond Euclidean distance (e.g., traffic, elevation, or service priority).
*   **Concept:** Use the H3 grid to visualize **"Routing Pressure"**—cells where high point density and high crossing-edge probability indicate potential bottlenecks.

---

## 3. Empirical Benchmarking
A publication-worthy paper requires rigorous comparison against the state-of-the-art.

*   **Baseline Solver:** Compare against **LKH-3** (Lin-Kernighan-Helsgaun) and **Google OR-Tools**.
*   **Metrics to Report:**
    *   **Optimality Gap:** How much longer is the HHTSP tour vs. the exact optimal? (Target: < 5%).
    *   **Time Complexity:** Show the linear $O(n)$ scaling for $N > 100,000$ points.
    *   **Memory Efficiency:** Compare the sparse planar graph of H3 cells vs. the dense distance matrix of classical solvers.

---

## 4. Publication Paths

### Path A: GIS & Spatial Engineering
*   **Target:** *International Journal of Geographical Information Science (IJGIS)* or *ACM SIGSPATIAL*.
*   **Key Argument:** "HHTSP provides a more natural spatial flow for urban logistics than traditional recursive partitioning."

### Path B: Visual Analytics (Human-in-the-Loop)
*   **Target:** *IEEE VIS* or *EuroVis*.
*   **Key Argument:** "Visualizing the TSP as a diagnostic grid allows human analysts to identify 'bottleneck cells' and manually refine decomposition boundaries where automated heuristics fail."

---

## 5. Next Steps for Implementation
1.  **Refactor Stitching:** Implement the boundary-point minimization logic.
2.  **Dataset Expansion:** Test on standard TSPLIB datasets (e.g., `d1291`, `fl3795`).
3.  **Visual Diagnostics:** Add a "heat map" layer to the Map component that colors hex cells by "stitching cost" or "improvement potential."
