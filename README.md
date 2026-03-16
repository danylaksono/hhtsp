# HHTSP: Hexagonal Hierarchical Travelling Salesman Problem

This is a 'recreational mathematics' project where I try and implement a simple solution for Travelling Salesman Problem. HHTSP is a geospatial optimisation project that implements a **Hierarchical Hexagonal Spatial Decomposition** approach to solve the Travelling Salesman Problem (TSP) efficiently. By leveraging the **H3 hexagonal grid system**, it reduces Euclidean TSP complexity from factorial search space to practical $O(n \log n)$ or even $O(n)$ time for large-scale geospatial datasets.

## Overview

The core goal of HHTSP is to produce near-optimal tours by exploiting the geometric properties of hexagons and hierarchical aggregation.

### Key Principles
1.  **Locality Principle**: Optimal tours rarely connect distant points before nearby ones.
2.  **Hexagonal Adjacency**: Hex grids approximate circular neighborhoods better than square grids, reducing edge-case distortions.
3.  **Hierarchical Aggregation**: Using H3's multi-resolution cells enables recursive decomposition and "divide and conquer" routing.

## Algorithm Workflow

1.  **Spatial Indexing**: Map all points to H3 cells at a chosen resolution.
2.  **Cell Clustering**: Group points by their H3 cell index and compute cell centroids.
3.  **Inter-cell Tour**: Solve a "macro" TSP on the centroids of occupied cells.
4.  **Intra-cell Tour**: Solve "micro" TSPs locally within each individual cell.
5.  **Tour Stitching**: Connect local tours based on the macro cell-level order.
6.  **Boundary Smoothing**: Apply local refinements (like 2-opt) to edges crossing cell boundaries.

## Tech Stack

-   **Framework**: [React](https://react.dev/) + [Vite](https://vitejs.dev/)
-   **Spatial Indexing**: [H3-js](https://h3geo.org/)
-   **Mapping**: [MapLibre GL JS](https://maplibre.org/)
-   **Styling**: [Tailwind CSS](https://tailwindcss.com/)
-   **Icons**: [Lucide React](https://lucide.dev/)

## Getting Started

### Prerequisites
- Node.js (v18 or higher recommended)
- npm or yarn

### Installation
```bash
# Clone the repository
git clone <repository-url>

# Install dependencies
npm install
```

### Development
```bash
# Run the development server
npm run dev
```

### Build
```bash
# Build for production
npm run build
```

## Author
Dany Laksono


