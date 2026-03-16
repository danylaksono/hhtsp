**Hexagonal Hierarchical Travelling Salesman (HHTSP)** using the H3 grid.

Goal: reduce Euclidean TSP complexity by **hierarchical hexagonal spatial decomposition**, producing near-optimal tours in (O(n \log n))–(O(n)) practical time instead of factorial search.

---

# 1. Core principle

Exploit three geometric properties:

1. **Locality principle**
   Optimal TSP tours rarely connect distant points before nearby points.

2. **Hexagonal adjacency optimality**
   A hex grid approximates circular neighbourhoods better than squares.

3. **Hierarchical aggregation**
   H3 provides multi-resolution cells enabling recursive decomposition.

---

# 2. Data structures

Input

```
P = {p1, p2, ..., pn}
```

Each point:

```
p = {id, lat, lon}
```

Derived fields

```
h3_r      = H3 index at resolution r
h3_parent = H3 index at resolution r-1
```

Graph structures

```
cellGraph      = adjacency graph of populated H3 cells
intraCellGraph = points inside a cell
```

---

# 3. Algorithm overview

```
1. Spatial indexing
2. Cell clustering
3. Inter-cell tour
4. Intra-cell tour
5. Stitching
6. Local optimisation
```

---

# 4. Step-by-step algorithm

## Step 1 — Spatial indexing

Choose resolution (r) so each cell holds ~5–20 points.

```
for p in P:
    p.h3 = H3.geoToH3(p.lat, p.lon, r)
```

Group points

```
cells = groupBy(p.h3)
```

Complexity

```
O(n)
```

---

# 5. Step 2 — Build cell graph

Compute centroid of each populated cell.

```
cellCentroid[c] = mean(point coordinates)
```

Create adjacency edges using H3 neighbours.

```
cellGraph = {
   node: cell
   edges: h3.kRing(cell,1)
}
```

Only keep edges where neighbour contains points.

This produces a **sparse planar graph**.

---

# 6. Step 3 — Inter-cell TSP

Solve TSP on cell centroids.

Number of nodes:

```
k = number of occupied cells
```

Typically

```
k << n
```

Use:

* nearest neighbour
* Christofides
* Lin-Kernighan

Result:

```
cellTour = ordered list of cells
```

---

# 7. Step 4 — Intra-cell TSP

Solve TSP locally within each cell.

```
for cell in cells:
    tour[cell] = solveTSP(points in cell)
```

Cells are small.

Brute force or exact solver becomes feasible.

---

# 8. Step 5 — Tour stitching

Connect local tours according to cell order.

For consecutive cells (A,B):

Find boundary points minimizing distance:

```
argmin distance(a,b)
a ∈ tour[A]
b ∈ tour[B]
```

Merge tours.

---

# 9. Step 6 — Boundary smoothing

Apply global refinement.

Common heuristics:

```
2-opt
3-opt
Lin-Kernighan
```

Only evaluate edges crossing neighbouring cells.

This keeps complexity low.

---

# 10. Pseudocode

```
function HHTSP(points, resolution):

    index points into H3 cells

    cells = group points by H3

    centroids = compute centroid of each cell

    cellTour = solveTSP(centroids)

    for each cell:
        localTour[cell] = solveTSP(points in cell)

    route = []

    for cell in cellTour:
        route = stitch(route, localTour[cell])

    route = localOptimization(route)

    return route
```

---

# 11. Complexity

Let

```
n = number of cities
k = number of cells
m = average points per cell
```

Where

```
n = k * m
```

Then

| stage        | complexity |
| ------------ | ---------- |
| indexing     | O(n)       |
| cell TSP     | O(k log k) |
| intra-cell   | k·O(m²)    |
| stitching    | O(km)      |
| optimisation | O(n log n) |

If

```
m ≈ 10
```

the algorithm scales roughly **linear with n**.

---

# 12. Advantages

1. Massive search space reduction.
2. Naturally parallelisable.
3. Spatially coherent routes.
4. Works well for **geospatial logistics**.

---

# 13. Possible improvements

### Multi-resolution routing

Use hierarchical H3 levels:

```
r-2  macro routing
r-1  regional routing
r    local routing
```

---

### Flow-aware stitching

Use **shared edges between adjacent hex cells** instead of centroid links.

---

### Demand-weighted routing

Cells weighted by number of stops.

---

# 14. Research novelty

A publishable extension:

**Hexagonal Hierarchical Travelling Salesman (HHTSP)**

Key contributions:

1. hierarchical hex tessellation routing
2. adjacency-restricted optimisation
3. multiscale route construction
4. GPU-friendly spatial indexing

Applications:

* logistics
* delivery routing
* drone coverage
* urban service planning

---

# 15. GIS implementation stack

Suitable with tools already in your workflow:

* DuckDB for spatial aggregation
* H3 for indexing
* MapLibre for visualisation

---

A stronger variant exists that uses **hexagonal wavefront routing and dual-graph traversal**, producing tours close to **Lin-Kernighan quality** but nearly linear in runtime.
