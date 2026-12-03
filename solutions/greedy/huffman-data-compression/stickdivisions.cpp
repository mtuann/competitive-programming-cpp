// Problem: Stick Divisions
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1161
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/greedy/huffman-data-compression/stickdivisions/
// Idea: run the cuts backwards: gluing two sticks costs their total, so the cheapest plan glues the two
// shortest sticks every time (Huffman). The answer can reach x * ceil(log2 n) = 1.8e10: long long.

#include <iostream>
#include <queue>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    long long x;
    int n;
    cin >> x >> n;
    priority_queue<long long, vector<long long>, greater<long long>> pq;
    for (int i = 0; i < n; i++) {
        long long d;
        cin >> d;
        pq.push(d);
    }

    long long cost = 0;
    while (pq.size() > 1) {
        long long a = pq.top(); pq.pop();
        long long b = pq.top(); pq.pop();
        cost += a + b;  // the cut that separates a and b costs a + b
        pq.push(a + b);
    }
    cout << cost << '\n';
    return 0;
}
