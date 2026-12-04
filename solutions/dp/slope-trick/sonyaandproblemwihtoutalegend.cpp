// Problem: Sonya and Problem Wihtout a Legend
// Judge: Codeforces 713C
// Source URL: https://codeforces.com/problemset/problem/713/C
// Topic: slope trick, prefix minimum + |x - a| (isotonic regression)
// Idea: a strictly increasing integer array c <=> c_i - i non-decreasing, so fit a non-decreasing sequence to
// a_i - i. f_i(x) = |x - a_i| + min over y <= x of f_{i-1}(y): after the prefix minimum only the left heap is
// left, and |x - a| costs max L - a when a < max L (isotonic_l1_fit of templates/dp/slope-trick-basic.cpp).

#include <iostream>
#include <queue>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    cin >> n;
    priority_queue<long long> left;  // L of f_i; R is empty after every prefix minimum
    long long cost = 0;              // up to 3000 * 10^9: needs 64 bits
    for (int i = 1; i <= n; ++i) {
        long long a;
        cin >> a;
        a -= i;  // strictly increasing -> non-decreasing
        left.push(a);
        if (left.top() > a) {  // the x - a part cuts at max L
            cost += left.top() - a;
            left.pop();
            left.push(a);
        }
    }
    cout << cost << '\n';
    return 0;
}
